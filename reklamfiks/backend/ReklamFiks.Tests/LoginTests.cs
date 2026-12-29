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
    public async Task Without_a_password_only_your_own_computer_gets_in()
    {
        using var open = new App { Environment = "Development", Config = { ["Studio:Password"] = "" } };
        var http = open.Visitor();
        async Task<int> Ask(string host, string header = "Accept", string value = "*/*")
        {
            var request = new HttpRequestMessage(HttpMethod.Get, "/api/studio/clients") { Headers = { Host = host } };
            request.Headers.TryAddWithoutValidation(header, value);
            return (int)(await http.SendAsync(request)).StatusCode;
        }

        Assert.Equal(200, await Ask("localhost:5174"));
        Assert.Equal(200, await Ask("127.0.0.1:5081", "Sec-Fetch-Site", "same-origin"));
        Assert.Equal(200, await Ask("[::1]:5081"));
        // Through a tunnel or the Wi-Fi it also arrives from this computer, but somebody else is asking.
        Assert.Equal(401, await Ask("something.tunnel.example"));
        Assert.Equal(401, await Ask("192.168.1.20:5174"));
        Assert.Equal(401, await Ask("localhost:5174", "X-Forwarded-For", "203.0.113.7"));
        // Another website in the same browser.
        Assert.Equal(401, await Ask("localhost:5081", "Sec-Fetch-Site", "cross-site"));
    }

    [Fact]
    public void Production_does_not_start_without_a_password()
    {
        using var open = new App { Config = { ["Studio:Password"] = "" } };
        Assert.ThrowsAny<Exception>(() => open.Visitor());
    }
}
