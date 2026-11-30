using System.Net;
using System.Net.Http.Json;
using MarketLens.Api.Tests.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace MarketLens.Api.Tests;

/// <summary>
/// Behind a proxy, sign-in rate limits must apply per client, not to everyone sharing the proxy.
/// </summary>
public class ForwardedHeadersTests(MarketLensFactory factory) : IClassFixture<MarketLensFactory>
{
    private const int AuthLimit = 2;

    private WebApplicationFactory<Program> BehindProxy(bool forwardedHeadersEnabled) =>
        factory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("RateLimiting:AuthPerMinute", AuthLimit.ToString());
            builder.UseSetting("ForwardedHeaders:Enabled", forwardedHeadersEnabled.ToString());
        });

    private static Task<HttpResponseMessage> LoginFrom(HttpClient client, string forwardedFor)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/account/login")
        {
            Content = JsonContent.Create(new { login = "nobody", password = "WrongPass1" })
        };
        request.Headers.Add("X-Forwarded-For", forwardedFor);
        return client.SendAsync(request);
    }

    [Fact]
    public async Task Each_client_gets_its_own_sign_in_limit()
    {
        var client = BehindProxy(forwardedHeadersEnabled: true).CreateClient();

        for (var i = 0; i < AuthLimit; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginFrom(client, "203.0.113.10")).StatusCode);

        Assert.Equal(HttpStatusCode.TooManyRequests, (await LoginFrom(client, "203.0.113.10")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await LoginFrom(client, "198.51.100.20")).StatusCode);
    }

    [Fact]
    public async Task Client_cannot_dodge_the_limit_by_spoofing_forwarded_for()
    {
        var client = BehindProxy(forwardedHeadersEnabled: true).CreateClient();

        // The proxy appends the real address last; a client-supplied value ends up to its left.
        for (var i = 0; i < AuthLimit; i++)
            await LoginFrom(client, $"10.0.0.{i}, 203.0.113.30");

        Assert.Equal(HttpStatusCode.TooManyRequests, (await LoginFrom(client, "10.0.0.99, 203.0.113.30")).StatusCode);
    }

    [Fact]
    public async Task Forwarded_headers_are_ignored_unless_enabled()
    {
        var client = BehindProxy(forwardedHeadersEnabled: false).CreateClient();

        // Without the middleware every request shares one bucket, whatever the header says.
        for (var i = 0; i < AuthLimit; i++)
            await LoginFrom(client, $"192.0.2.{i}");

        Assert.Equal(HttpStatusCode.TooManyRequests, (await LoginFrom(client, "192.0.2.200")).StatusCode);
    }
}
