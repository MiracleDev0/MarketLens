using System.Net;
using System.Text;
using MarketLens.Api.Services.MarketData;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace MarketLens.Api.Tests;

public class FmpMarketDataServiceTests
{
    private int _requests;

    private FmpMarketDataService CreateService(Func<HttpRequestMessage, (HttpStatusCode, string)> respond, string? apiKey = "key")
    {
        var handler = new StubHandler(req =>
        {
            _requests++;
            var (status, body) = respond(req);
            return new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
        });
        var http = new HttpClient(handler) { BaseAddress = new Uri("https://fmp.test/stable/") };
        return new FmpMarketDataService(http, new MemoryCache(new MemoryCacheOptions()),
            Options.Create(new FmpOptions { ApiKey = apiKey }), NullLogger<FmpMarketDataService>.Instance);
    }

    [Fact]
    public async Task Maps_stable_profile_fields()
    {
        var service = CreateService(_ => (HttpStatusCode.OK,
            """[{"symbol":"AAPL","companyName":"Apple Inc.","price":232.1,"marketCap":3.48e12,"lastDividend":1.01,"change":-2.5}]"""));

        var profile = await service.GetProfileAsync("AAPL");

        Assert.NotNull(profile);
        Assert.Equal(3_480_000_000_000, profile.MarketCap);
        Assert.Equal(1.01m, profile.LastDividend);
        Assert.Equal(-2.5m, profile.Change);
    }

    [Fact]
    public async Task Maps_legacy_profile_field_names()
    {
        var service = CreateService(_ => (HttpStatusCode.OK,
            """[{"symbol":"AAPL","companyName":"Apple Inc.","price":1,"mktCap":123,"lastDiv":0.5,"changes":2}]"""));

        var profile = await service.GetProfileAsync("AAPL");

        Assert.Equal(123, profile!.MarketCap);
        Assert.Equal(0.5m, profile.LastDividend);
        Assert.Equal(2m, profile.Change);
    }

    [Fact]
    public async Task Empty_profile_array_means_unknown_symbol()
    {
        var service = CreateService(_ => (HttpStatusCode.OK, "[]"));

        Assert.Null(await service.GetProfileAsync("NOPE"));
    }

    [Fact]
    public async Task Computes_margins_from_income_statement()
    {
        var service = CreateService(_ => (HttpStatusCode.OK,
            """[{"date":"2024-09-28","fiscalYear":"2024","revenue":200,"grossProfit":100,"operatingIncome":50,"netIncome":20,"epsdiluted":1.5}]"""));

        var statement = Assert.Single(await service.GetIncomeStatementsAsync("AAPL"));

        Assert.Equal(0.5m, statement.GrossMargin);
        Assert.Equal(0.25m, statement.OperatingMargin);
        Assert.Equal(0.1m, statement.NetMargin);
        Assert.Equal(1.5m, statement.EpsDiluted);
    }

    [Fact]
    public async Task Never_calls_provider_without_an_api_key()
    {
        var service = CreateService(_ => (HttpStatusCode.OK, "[]"), apiKey: "");

        var ex = await Assert.ThrowsAsync<MarketDataException>(() => service.GetProfileAsync("AAPL"));

        Assert.Equal(MarketDataError.NotConfigured, ex.Error);
        Assert.Equal(0, _requests);
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized, """{"Error Message":"Invalid API KEY."}""", MarketDataError.NotConfigured)]
    [InlineData(HttpStatusCode.TooManyRequests, """{"Error Message":"Limit Reach."}""", MarketDataError.RateLimited)]
    [InlineData(HttpStatusCode.PaymentRequired, "Premium Query Parameter", MarketDataError.NotAvailable)]
    [InlineData(HttpStatusCode.OK, "Restricted Endpoint: upgrade your plan", MarketDataError.NotAvailable)]
    [InlineData(HttpStatusCode.InternalServerError, "oops", MarketDataError.Upstream)]
    public async Task Classifies_provider_errors(HttpStatusCode status, string body, MarketDataError expected)
    {
        var service = CreateService(_ => (status, body));

        var ex = await Assert.ThrowsAsync<MarketDataException>(() => service.GetProfileAsync("AAPL"));

        Assert.Equal(expected, ex.Error);
    }

    [Fact]
    public async Task Caches_successful_responses_and_keeps_key_out_of_cache()
    {
        string? requestedUrl = null;
        var service = CreateService(req =>
        {
            requestedUrl = req.RequestUri!.ToString();
            return (HttpStatusCode.OK, """[{"symbol":"AAPL","companyName":"Apple"}]""");
        });

        await service.GetProfileAsync("AAPL");
        await service.GetProfileAsync("AAPL");

        Assert.Equal(1, _requests);
        Assert.Contains("apikey=key", requestedUrl);
    }

    [Fact]
    public async Task Search_merges_symbol_and_name_results_without_duplicates()
    {
        var service = CreateService(req => req.RequestUri!.AbsolutePath.EndsWith("search-symbol")
            ? (HttpStatusCode.OK, """[{"symbol":"AAPL","name":"Apple Inc."}]""")
            : (HttpStatusCode.OK, """[{"symbol":"AAPL","name":"Apple Inc."},{"symbol":"APLE","name":"Apple Hospitality"}]"""));

        var results = await service.SearchAsync("apple");

        Assert.Equal(["AAPL", "APLE"], results.Select(r => r.Symbol));
    }

    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
            Task.FromResult(respond(request));
    }
}
