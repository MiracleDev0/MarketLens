using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace MarketLens.Api;

public static class RateLimitPolicies
{
    /// <summary>Sign-in and registration: slows down credential stuffing.</summary>
    public const string Auth = "auth";

    /// <summary>Market data proxy: protects the provider's daily quota.</summary>
    public const string Market = "market";

    public static IServiceCollection AddMarketLensRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(Auth, ctx => FixedWindowPerClient(ctx, PermitsPerMinute(ctx, "Auth", 10)));
            options.AddPolicy(Market, ctx => FixedWindowPerClient(ctx, PermitsPerMinute(ctx, "Market", 120)));
        });
        return services;
    }

    /// <summary>Reads <c>RateLimiting:{name}PerMinute</c>, falling back to a default.</summary>
    private static int PermitsPerMinute(HttpContext ctx, string name, int fallback) =>
        ctx.RequestServices.GetRequiredService<IConfiguration>().GetValue($"RateLimiting:{name}PerMinute", fallback);

    private static RateLimitPartition<string> FixedWindowPerClient(HttpContext ctx, int permits) =>
        RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            });
}
