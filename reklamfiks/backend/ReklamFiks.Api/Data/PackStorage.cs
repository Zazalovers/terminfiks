using System.Text.RegularExpressions;
using ReklamFiks.Api.Models;

namespace ReklamFiks.Api.Data;

/// <summary>Where the database, the login keys and the files live. One folder, so a backup is one copy.</summary>
public class DataFolder
{
    public string Root { get; }
    public string Database => Path.Combine(Root, "reklamfiks.db");
    public string Files => Path.Combine(Root, "files");
    public string Keys => Path.Combine(Root, "keys");

    public DataFolder(IConfiguration config, IHostEnvironment env)
    {
        Root = Path.GetFullPath(config["Data:Path"] ?? "storage", env.ContentRootPath);
        Directory.CreateDirectory(Files);
        Directory.CreateDirectory(Keys);
    }
}

/// <summary>Pack files on disk: files/{pack}/{variant}/{name}.</summary>
public partial class PackStorage(DataFolder folder)
{
    /// <summary>Only these names exist. Everything else is refused, so a name can never leave the folder.</summary>
    [GeneratedRegex(@"\A(ad-[1-9]-(feed|story|square)\.jpg|reel\.mp4|photo\.jpg)\z")]
    private static partial Regex KnownName();

    /// <summary>Reads "final/ad-1-feed.jpg" from a URL. False for everything the app doesn't know.</summary>
    public static bool TryRead(string variant, string name, out FileVariant known)
    {
        known = variant switch { "source" => FileVariant.Source, "preview" => FileVariant.Preview, _ => FileVariant.Final };
        var spelling = known.ToString().ToLowerInvariant();
        return variant == spelling && KnownName().IsMatch(name) && (known == FileVariant.Source) == (name == "photo.jpg");
    }

    public static string ContentType(string name) => name.EndsWith(".mp4", StringComparison.Ordinal) ? "video/mp4" : "image/jpeg";

    public string PathOf(int packId, FileVariant variant, string name) =>
        Path.Combine(folder.Files, packId.ToString(), variant.ToString().ToLowerInvariant(), name);

    public async Task<long> Save(int packId, FileVariant variant, string name, Stream content, CancellationToken stop)
    {
        var path = PathOf(packId, variant, name);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        // Write next to it first: a broken upload must not replace a good file.
        var temp = $"{path}.{Guid.NewGuid():N}.tmp";
        try
        {
            await using (var file = File.Create(temp)) await content.CopyToAsync(file, stop);
            File.Move(temp, path, overwrite: true);
        }
        finally
        {
            File.Delete(temp);
        }
        return new FileInfo(path).Length;
    }

    public void DeletePack(int packId)
    {
        var path = Path.Combine(folder.Files, packId.ToString());
        if (Directory.Exists(path)) Directory.Delete(path, recursive: true);
    }
}
