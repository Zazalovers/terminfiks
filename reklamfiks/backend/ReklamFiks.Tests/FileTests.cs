using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ReklamFiks.Tests;

/// <summary>Upload, download and deletion of files (A11).</summary>
public class FileTests : ApiTest
{
    [Theory]
    [InlineData("final", "../../../../etc/passwd")]
    [InlineData("final", "..%2F..%2Fevil.jpg")]
    [InlineData("final", "page.html")]
    [InlineData("final", "script.svg")]
    [InlineData("other", "ad-1-feed.jpg")]
    public async Task Strange_file_names_are_refused(string variant, string name)
    {
        var seller = await App.Seller();
        var (pack, _) = await NewPack(seller, await NewShop(seller));
        var response = await seller.PutAsync($"/api/studio/packs/{pack}/files/{variant}/{name}", new StringContent("x"));
        Assert.True(response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.NotFound or HttpStatusCode.MethodNotAllowed, response.StatusCode.ToString());
        Assert.Equal(3, Directory.GetFiles(App.Folder, "*", SearchOption.AllDirectories).Count(f => f.Contains($"{Path.DirectorySeparatorChar}files{Path.DirectorySeparatorChar}")));
    }

    [Fact]
    public async Task Videos_can_be_played_in_parts_and_cannot_be_read_as_a_page()
    {
        var seller = await App.Seller();
        var (pack, token) = await NewPack(seller, await NewShop(seller));
        await Upload(seller, pack, "preview", "reel.mp4", "0123456789");
        await seller.Post($"/api/studio/packs/{pack}/sent");
        var request = new HttpRequestMessage(HttpMethod.Get, $"/api/public/packs/{token}/files/preview/reel.mp4");
        request.Headers.Range = new RangeHeaderValue(2, 5);
        var response = await App.Visitor().SendAsync(request);
        Assert.Equal(HttpStatusCode.PartialContent, response.StatusCode);
        Assert.Equal("2345", await response.Content.ReadAsStringAsync());
        Assert.Equal("video/mp4", response.Content.Headers.ContentType!.MediaType);
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
    }

    [Fact]
    public async Task Deleting_a_shop_deletes_its_files_too()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (pack, token) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{pack}/sent");
        await seller.Send(HttpMethod.Delete, $"/api/studio/clients/{client}");
        Assert.Equal(404, await owner.Status($"/api/public/packs/{token}"));
        Assert.Empty(Directory.GetFiles(Path.Combine(App.Folder, "files"), "*", SearchOption.AllDirectories));
    }
}
