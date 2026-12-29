using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ReklamFiks.Tests;

/// <summary>Only the seller gets into the studio.</summary>
public class LoginTests : ApiTest
{
    [Fact]
    public async Task Studio_is_closed_without_the_password()
    {
        var visitor = App.Visitor();
        foreach (var url in new[] { "dashboard", "clients", "clients/1", "packs/1", "packs/1/files/final/ad-1-feed.jpg", "settings" })
            Assert.Equal(401, await visitor.Status($"/api/studio/{url}"));
        Assert.Equal(401, await visitor.Status(HttpMethod.Post, "/api/studio/ai/pack", new { }));
        Assert.Equal(401, await visitor.Status(HttpMethod.Post, "/api/login", new { password = "wrong" }));
        Assert.Equal(401, await visitor.Status("/api/studio/clients"));
    }

    [Fact]
    public async Task Login_cookie_cannot_be_read_or_sent_by_other_sites()
    {
        var response = await App.Visitor().PostAsJsonAsync("/api/login", new { password = ReklamFiks.Tests.App.Password });
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie")).ToLowerInvariant();
        Assert.Contains("httponly", cookie);
        Assert.Contains("samesite=strict", cookie);
        Assert.Contains("secure", cookie);
    }

    [Fact]
    public async Task Guessing_the_password_is_slowed_down()
    {
        var visitor = App.Visitor();
        var codes = new List<int>();
        for (var i = 0; i < 12; i++) codes.Add(await visitor.Status(HttpMethod.Post, "/api/login", new { password = $"guess {i}" }));
        Assert.Contains(429, codes);
    }

    [Fact]
    public void Production_does_not_start_without_a_password()
    {
        using var open = new App { Config = { ["Studio:Password"] = "" } };
        Assert.ThrowsAny<Exception>(() => open.Visitor());
    }
}
