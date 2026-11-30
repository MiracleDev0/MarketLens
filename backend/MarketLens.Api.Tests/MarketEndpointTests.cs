using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MarketLens.Api.Tests.Infrastructure;

namespace MarketLens.Api.Tests;

public class MarketEndpointTests(MarketLensFactory factory) : IClassFixture<MarketLensFactory>
{
    [Fact]
    public async Task Unknown_symbol_returns_404()
    {
        var response = await factory.CreateClient().GetAsync("/api/market/NOPE/profile");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Invalid_symbol_does_not_match_route()
    {
        var response = await factory.CreateClient().GetAsync("/api/market/not%20a%20symbol/profile");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/market/AAPL/metrics", HttpStatusCode.Forbidden, "market_data_not_available")]
    [InlineData("/api/market/AAPL/income-statement", HttpStatusCode.ServiceUnavailable, "market_data_not_configured")]
    public async Task Provider_errors_become_problem_details_with_a_code(string url, HttpStatusCode status, string code)
    {
        var response = await factory.CreateClient().GetAsync(url);

        Assert.Equal(status, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(code, body.GetProperty("code").GetString());
    }

    [Fact]
    public async Task Search_ranks_large_us_companies_first_and_unknown_listings_last()
    {
        var results = await factory.CreateClient().GetFromJsonAsync<List<JsonElement>>("/api/market/search?query=micro");

        Assert.Equal(["MSFT", "MLGO", "ZZZZ.X"], results!.Select(r => r.GetProperty("symbol").GetString()));
    }

    [Fact]
    public async Task Search_boosts_an_exact_ticker_match()
    {
        var results = await factory.CreateClient().GetFromJsonAsync<List<JsonElement>>("/api/market/search?query=MSFT");

        Assert.Equal("MSFT", results![0].GetProperty("symbol").GetString());
    }

    [Fact]
    public async Task Search_validates_query_length()
    {
        var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/market/search?query=")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/market/search?query=AA")).StatusCode);
    }
}
