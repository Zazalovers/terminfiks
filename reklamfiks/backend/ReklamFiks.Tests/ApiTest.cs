using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ReklamFiks.Tests;

/// <summary>A running app for each test, plus shortcuts to get to the interesting part.</summary>
public abstract class ApiTest : IDisposable
{
    protected App App { get; } = new();

    public void Dispose()
    {
        App.Dispose();
        GC.SuppressFinalize(this);
    }

    protected static object Shop(string name = "Berber Shala", string whatsApp = "41790001234", string instagram = "", string city = "Winterthur", string currency = "CHF") => new
    {
        name, city, category = "barber", whatsApp, instagram, currency, note = "",
        brief = new { name, city, language = "de", accent = "#f2541b" },
    };

    protected static readonly object Design = new
    {
        brief = new { name = "Berber Shala", language = "de", accent = "#f2541b", details = "only for the studio" },
        ads = new[] { new { design = "poster", headline = "Haare wachsen.", caption = "Komm vorbei.", hashtags = new[] { "#winterthur" } } },
        plan = new { radiusKm = 5, ageMin = 16, ageMax = 45, days = 7, tip = "Nur Ort und Alter einstellen." },
        source = "builtin",
    };

    protected static async Task Upload(HttpClient seller, int pack, string variant, string name, string content = "bytes")
    {
        var body = new StringContent(content);
        body.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        (await seller.PutAsync($"/api/studio/packs/{pack}/files/{variant}/{name}", body)).EnsureSuccessStatusCode();
    }

    protected static async Task<int> NewShop(HttpClient seller, object? shop = null) =>
        (await seller.Post("/api/studio/clients", shop ?? Shop())).GetProperty("id").GetInt32();

    /// <summary>Makes a pack with a preview and a clean file. Returns its id and token.</summary>
    protected static async Task<(int Id, string Token)> NewPack(HttpClient seller, int client)
    {
        var pack = await seller.Post($"/api/studio/clients/{client}/packs");
        var id = pack.GetProperty("id").GetInt32();
        await seller.Put($"/api/studio/packs/{id}", new { design = Design });
        await Upload(seller, id, "preview", "ad-1-feed.jpg", "small");
        await Upload(seller, id, "final", "ad-1-feed.jpg", "clean");
        await Upload(seller, id, "source", "photo.jpg", "private");
        return (id, pack.GetProperty("token").GetString()!);
    }

    protected static async Task<string?> TodoOf(HttpClient seller) =>
        (await seller.Json("/api/studio/dashboard")).GetProperty("todos").EnumerateArray().Select(t => t.GetProperty("kind").GetString()).FirstOrDefault();
}
