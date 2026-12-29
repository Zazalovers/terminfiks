using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using ReklamFiks.Api.Ai;

namespace ReklamFiks.Api.Endpoints;

/// <summary>One seller, one password. It comes from the setting Studio:Password (environment: Studio__Password).</summary>
public static class LoginEndpoints
{
    public const string SellerPolicy = "Seller";

    public static void AddSellerLogin(this WebApplicationBuilder builder)
    {
        var password = builder.Configuration["Studio:Password"] ?? "";
        var development = builder.Environment.IsDevelopment();
        if (password.Length < 10 && !development)
            throw new InvalidOperationException("Set Studio__Password to at least 10 characters. Without it, everybody could open the studio.");

        builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
        {
            options.Cookie.Name = "reklamfiks";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.SecurePolicy = development ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
            options.ExpireTimeSpan = TimeSpan.FromDays(30);
            // This is an API: say 401 instead of sending people to a login page.
            options.Events.OnRedirectToLogin = context =>
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            };
            options.Events.OnRedirectToAccessDenied = options.Events.OnRedirectToLogin;
        });

        // On your own computer it also works without a password.
        var open = development && password.Length == 0;
        builder.Services.AddAuthorizationBuilder().AddPolicy(SellerPolicy, policy => policy.RequireAssertion(context =>
            context.User.Identity?.IsAuthenticated == true || (open && context.Resource is HttpContext http && IsLocal(http))));
    }

    /// <summary>
    /// Somebody at this computer is asking. The address alone doesn't say so: a tunnel, the Wi-Fi (vite --host)
    /// and other websites in the same browser arrive from here as well.
    /// </summary>
    private static bool IsLocal(HttpContext http)
    {
        var request = http.Request;
        return (http.Connection.RemoteIpAddress is not { } ip || IPAddress.IsLoopback(ip))
            && request.Host.Host is "localhost" or "127.0.0.1" or "[::1]"
            && !request.Headers.ContainsKey("X-Forwarded-For")
            && (string?)request.Headers["Sec-Fetch-Site"] is null or "same-origin" or "none";
    }

    public static void MapLogin(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/login", async (LoginInput input, HttpContext http, IConfiguration config) =>
        {
            var expected = config["Studio:Password"] ?? "";
            if (expected.Length == 0 || !SameText(input.Password ?? "", expected)) return Results.Unauthorized();
            var identity = new ClaimsIdentity([new Claim(ClaimTypes.Name, "seller")], CookieAuthenticationDefaults.AuthenticationScheme);
            await http.SignInAsync(new ClaimsPrincipal(identity), new AuthenticationProperties { IsPersistent = true });
            return Results.NoContent();
        }).RequireRateLimiting(Limits.Login);

        // What the front end needs to know before it shows the studio.
        app.MapGet("/api/session", async (HttpContext http, IAuthorizationService rules, IConfiguration config, AdWriter writer) =>
        {
            var signedIn = (await rules.AuthorizeAsync(http.User, http, SellerPolicy)).Succeeded;
            return new { signedIn, canSignIn = !string.IsNullOrEmpty(config["Studio:Password"]), ai = signedIn && writer.Available };
        });

        app.MapPost("/api/logout", async (HttpContext http) =>
        {
            await http.SignOutAsync();
            return Results.NoContent();
        });
    }

    /// <summary>Takes the same time for every wrong password, so the time gives nothing away.</summary>
    private static bool SameText(string a, string b) =>
        CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(a)), SHA256.HashData(Encoding.UTF8.GetBytes(b)));
}
