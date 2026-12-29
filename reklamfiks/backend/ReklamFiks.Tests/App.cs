using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;

namespace ReklamFiks.Tests;

/// <summary>The real app with its own empty folder and a clock the test can move.</summary>
public sealed class App : WebApplicationFactory<Program>
{
    public const string Password = "geheim-geheim-123";

    public string Folder { get; } = Path.Combine(Path.GetTempPath(), "reklamfiks-tests", Guid.NewGuid().ToString("N"));
    public FakeTimeProvider Clock { get; } = new(new DateTimeOffset(2027, 3, 10, 12, 0, 0, TimeSpan.Zero));
    public Dictionary<string, string> Config { get; } = new()
    {
        ["Studio:Password"] = Password,
        // Never use a key from the computer that runs the tests.
        ["ANTHROPIC_API_KEY"] = "",
    };
    public string Environment { get; set; } = "Production";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(Environment);
        builder.UseSetting("Data:Path", Folder);
        // Stands in for the built front end.
        var web = Directory.CreateDirectory(Path.Combine(Folder, "web")).FullName;
        File.WriteAllText(Path.Combine(web, "index.html"), "<!doctype html><html><head><title>ReklamFiks</title></head><body></body></html>");
        builder.UseWebRoot(web);
        foreach (var (key, value) in Config) builder.UseSetting(key, value);
        builder.ConfigureTestServices(services => services.AddSingleton<TimeProvider>(Clock));
    }

    /// <summary>Somebody without a login. Cookies work, redirects are not followed.</summary>
    public HttpClient Visitor() => CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });

    public async Task<HttpClient> Seller()
    {
        var http = Visitor();
        (await http.PostAsJsonAsync("/api/login", new { password = Password })).EnsureSuccessStatusCode();
        return http;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (Directory.Exists(Folder)) Directory.Delete(Folder, recursive: true);
    }
}

public static class Http
{
    public static async Task<JsonElement> Json(this HttpClient http, string url) => await http.GetFromJsonAsync<JsonElement>(url);

    public static async Task<JsonElement> Send(this HttpClient http, HttpMethod method, string url, object? body = null)
    {
        var response = await http.SendAsync(new HttpRequestMessage(method, url) { Content = body is null ? null : JsonContent.Create(body) });
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"{method} {url} → {(int)response.StatusCode} {text}");
        return text.Length == 0 ? default : JsonSerializer.Deserialize<JsonElement>(text);
    }

    public static Task<JsonElement> Post(this HttpClient http, string url, object? body = null) => http.Send(HttpMethod.Post, url, body);
    public static Task<JsonElement> Put(this HttpClient http, string url, object? body = null) => http.Send(HttpMethod.Put, url, body);

    public static async Task<int> Status(this HttpClient http, HttpMethod method, string url, object? body = null) =>
        (int)(await http.SendAsync(new HttpRequestMessage(method, url) { Content = body is null ? null : JsonContent.Create(body) })).StatusCode;

    public static Task<int> Status(this HttpClient http, string url) => http.Status(HttpMethod.Get, url);
}
