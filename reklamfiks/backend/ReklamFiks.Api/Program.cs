using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using ReklamFiks.Api.Ai;
using ReklamFiks.Api.Data;
using ReklamFiks.Api.Endpoints;
using ReklamFiks.Api.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton<DataFolder>();
builder.Services.AddSingleton<PackStorage>();
builder.Services.AddSingleton<AdWriter>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddDbContext<AppDbContext>((services, options) =>
    options.UseSqlite($"Data Source={services.GetRequiredService<DataFolder>().Database}"));

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter<Currency>()); // "CHF", not "chf"
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
});
builder.Services.AddValidation();
builder.Services.AddLimits();
builder.AddSellerLogin();

// Keep the login after a restart.
builder.Services.AddDataProtection().SetApplicationName("ReklamFiks");
builder.Services.AddOptions<Microsoft.AspNetCore.DataProtection.KeyManagement.KeyManagementOptions>()
    .Configure<DataFolder, ILoggerFactory>((options, folder, log) =>
        options.XmlRepository = new Microsoft.AspNetCore.DataProtection.Repositories.FileSystemXmlRepository(new DirectoryInfo(folder.Keys), log));

var app = builder.Build();

// Create or update the SQLite tables on start, so a fresh clone works with one command.
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}

app.Use((context, next) =>
{
    var headers = context.Response.Headers;
    headers.XContentTypeOptions = "nosniff";
    headers.XFrameOptions = "DENY";
    // The private link is the key to a pack, so no other site may see it.
    headers["Referrer-Policy"] = "no-referrer";
    headers.ContentSecurityPolicy =
        "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
    if (context.Request.Path.StartsWithSegments("/p") || context.Request.Path.StartsWithSegments("/api")) headers["X-Robots-Tag"] = "noindex";
    return next(context);
});

// The built front end, when there is one (see Dockerfile). In development, Vite serves it.
app.UseDefaultFiles();
// Vite puts a hash into the names in /assets, so those can stay in the browser. The page itself is always asked for.
var files = new StaticFileOptions
{
    OnPrepareResponse = file => file.Context.Response.Headers.CacheControl =
        file.Context.Request.Path.StartsWithSegments("/assets") ? "public, max-age=31536000, immutable" : "no-cache",
};
app.UseStaticFiles(files);

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", async (AppDbContext db) =>
{
    var dbOk = await db.Database.CanConnectAsync();
    var body = new { status = dbOk ? "ok" : "degraded", database = dbOk ? "ok" : "unreachable" };
    return dbOk ? Results.Ok(body) : Results.Json(body, statusCode: 503);
});

app.MapLogin();
app.MapPublic();
app.MapStudio().MapAi();
app.MapLinkPreview();
app.MapFallback("/api/{**rest}", () => Results.NotFound());
app.MapFallbackToFile("index.html", files);

app.Run();
