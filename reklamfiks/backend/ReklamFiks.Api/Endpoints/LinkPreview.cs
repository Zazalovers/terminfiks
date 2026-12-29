using System.Text.Encodings.Web;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using ReklamFiks.Api.Data;
using ReklamFiks.Api.Models;
using ReklamFiks.Api.Rules;

namespace ReklamFiks.Api.Endpoints;

/// <summary>
/// The page is made in the browser, but WhatsApp and Instagram only read the HTML of a link.
/// So the title and the picture of a sample are added here, before the page goes out.
/// </summary>
public static class LinkPreview
{
    public static void MapLinkPreview(this IEndpointRouteBuilder app) =>
        app.MapGet("/p/{token}", async (string token, HttpContext http, AppDbContext db, IWebHostEnvironment env, TimeProvider clock) =>
        {
            var page = env.WebRootFileProvider.GetFileInfo("index.html");
            if (!page.Exists) return Results.NotFound(); // no built front end
            using var reader = new StreamReader(page.CreateReadStream());
            var html = await reader.ReadToEndAsync();

            var pack = await db.Packs.AsNoTracking().Include(p => p.Client).SingleOrDefaultAsync(p => p.Token == token && p.SentAt != null);
            if (pack is not null && !PackRules.IsExpired(pack, clock.GetUtcNow().UtcDateTime))
                html = html.Replace("</head>", Tags(pack, $"{http.Request.Scheme}://{http.Request.Host}") + "</head>");

            http.Response.Headers.CacheControl = "no-cache";
            return Results.Content(html, "text/html; charset=utf-8");
        });

    private static string Tags(Pack pack, string site)
    {
        var (title, text) = (string?)JsonNode.Parse(pack.DesignJson)?["brief"]?["language"] switch
        {
            "sq" => ("Reklamat për", "Tri reklama dhe një Reel. Shikimi është falas."),
            "de" => ("Anzeigen für", "Drei Anzeigen und ein Reel. Anschauen kostet nichts."),
            _ => ("Ads for", "Three ads and a Reel. Looking is free."),
        };
        var encode = HtmlEncoder.Default;
        return $"""
            <meta property="og:title" content="{encode.Encode($"{title} {pack.Client!.Name}")}" />
            <meta property="og:description" content="{encode.Encode(text)}" />
            <meta property="og:image" content="{encode.Encode($"{site}/api/public/packs/{pack.Token}/files/preview/ad-1-feed.jpg")}" />
            <meta property="og:type" content="website" />
            """;
    }
}
