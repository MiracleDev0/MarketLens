using Microsoft.AspNetCore.HttpOverrides;

namespace MarketLens.Api.Infrastructure;

/// <summary>
/// Behind a hosting platform's reverse proxy (Render, Azure App Service, ...), every request
/// arrives from the proxy's address. Forwarded headers restore the client's IP and scheme,
/// which per-client rate limiting depends on.
/// </summary>
public static class ForwardedHeadersSetup
{
    public const string EnabledKey = "ForwardedHeaders:Enabled";

    public static IServiceCollection AddProxyForwardedHeaders(this IServiceCollection services)
    {
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

            // Platform proxy addresses aren't fixed, so don't restrict by proxy IP. Instead,
            // only the last hop is trusted: that's the entry the platform's proxy appended.
            // Anything a client puts in X-Forwarded-For itself sits further left and is ignored.
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
            options.ForwardLimit = 1;
        });
        return services;
    }

    /// <summary>
    /// Applies forwarded headers when <c>ForwardedHeaders:Enabled</c> is true. Only enable it
    /// when the app is reachable solely through a trusted proxy.
    /// </summary>
    public static WebApplication UseProxyForwardedHeaders(this WebApplication app)
    {
        if (app.Configuration.GetValue(EnabledKey, false))
            app.UseForwardedHeaders();
        return app;
    }
}
