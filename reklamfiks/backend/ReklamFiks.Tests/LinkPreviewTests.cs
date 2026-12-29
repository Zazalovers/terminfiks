using System.Net;
using System.Text.RegularExpressions;

namespace ReklamFiks.Tests;

/// <summary>What WhatsApp reads before it shows a link.</summary>
public class LinkPreviewTests : ApiTest
{
    [Fact]
    public async Task A_sample_link_shows_the_shops_own_ad_in_the_chat()
    {
        var seller = await App.Seller();
        var visitor = App.Visitor();
        var (pack, token) = await NewPack(seller, await NewShop(seller));
        await seller.Post($"/api/studio/packs/{pack}/sent");

        var page = await visitor.GetStringAsync($"/p/{token}");
        Assert.Contains("<meta property=\"og:title\" content=\"Anzeigen für Berber Shala\"", WebUtility.HtmlDecode(page));
        var image = Regex.Match(page, "og:image\" content=\"([^\"]+)\"").Groups[1].Value;
        Assert.StartsWith("https://localhost/", image);
        Assert.Equal("small", await visitor.GetStringAsync(image));

        // Reading the preview is not the same as the owner looking at it.
        Assert.Equal(0, (await seller.Json($"/api/studio/packs/{pack}")).GetProperty("openCount").GetInt32());
    }

    [Fact]
    public async Task A_shop_name_cannot_add_code_to_the_page()
    {
        var seller = await App.Seller();
        var (pack, token) = await NewPack(seller, await NewShop(seller, Shop("\"><script>alert(1)</script>")));
        await seller.Post($"/api/studio/packs/{pack}/sent");

        Assert.DoesNotContain("<script>", await App.Visitor().GetStringAsync($"/p/{token}"));
    }

    [Fact]
    public async Task Unknown_and_unsent_links_open_the_page_without_a_preview()
    {
        var seller = await App.Seller();
        var (_, draft) = await NewPack(seller, await NewShop(seller));

        foreach (var token in new[] { draft, "nope" })
        {
            var page = await App.Visitor().GetStringAsync($"/p/{token}");
            Assert.Contains("<title>ReklamFiks</title>", page);
            Assert.DoesNotContain("og:", page);
        }
    }
}
