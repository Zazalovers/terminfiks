using System.Threading.RateLimiting;

namespace ReklamFiks.Api.Endpoints;

/// <summary>How often one address may knock.</summary>
public static class Limits
{
    public const string Login = "login";
    public const string Leads = "leads";
    public const string Answers = "answers";

    public static void AddLimits(this IServiceCollection services) => services.AddRateLimiter(options =>
    {
        options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
        Add(Login, 8, TimeSpan.FromMinutes(5));
        Add(Leads, 5, TimeSpan.FromMinutes(10));
        Add(Answers, 30, TimeSpan.FromMinutes(1));

        void Add(string name, int permits, TimeSpan window) => options.AddPolicy(name, http =>
            RateLimitPartition.GetFixedWindowLimiter(http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window }));
    });
}
