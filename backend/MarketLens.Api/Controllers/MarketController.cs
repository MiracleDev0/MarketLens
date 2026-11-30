using MarketLens.Api.Dtos;
using MarketLens.Api.Services.MarketData;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MarketLens.Api.Controllers;

/// <summary>
/// Read-only market data. These endpoints proxy the market data provider so the
/// provider's API key never reaches the browser. Provider errors are turned into
/// ProblemDetails responses by <see cref="Infrastructure.MarketDataExceptionHandler"/>.
/// </summary>
[ApiController]
[Route("api/market")]
[Produces("application/json")]
[EnableRateLimiting(RateLimitPolicies.Market)]
public class MarketController(IMarketDataService marketData, IFilingsService filings) : ControllerBase
{
    private const string Symbol = "{symbol:regex(^[[A-Za-z0-9.^=-]]{{1,16}}$)}";

    /// <summary>Searches companies by ticker or name.</summary>
    [HttpGet("search")]
    public async Task<ActionResult<IReadOnlyList<SearchResultDto>>> Search([FromQuery] string query, CancellationToken ct)
    {
        query = query?.Trim() ?? "";
        if (query.Length is < 1 or > 50)
        {
            return ValidationProblem(detail: "Query must be between 1 and 50 characters.");
        }
        // The provider's search is broad (global listings, funds) but its ordering is poor, and on the
        // free plan it can miss big names entirely ("micro" doesn't return Microsoft). SEC's directory
        // of US-listed companies fills that gap and gives a size-based ranking.
        var providerTask = marketData.SearchAsync(query, ct);
        var secTask = TryAsync(() => filings.SearchCompaniesAsync(query, 5, ct));
        var ranksTask = TryAsync(() => filings.GetTickerRanksAsync(ct));

        var sec = await secTask ?? [];
        var ranks = await ranksTask ?? new Dictionary<string, int>();

        IReadOnlyList<SearchResultDto> provider;
        try
        {
            provider = await providerTask;
        }
        catch (MarketDataException) when (sec.Count > 0)
        {
            provider = []; // provider down or out of quota: SEC results alone are still useful
        }

        var results = provider
            .Concat(sec) // provider first, so its richer names/currencies win for duplicates
            .DistinctBy(r => r.Symbol, StringComparer.OrdinalIgnoreCase)
            .OrderBy(r => Score(r.Symbol))
            .Take(20)
            .ToList();

        return Ok(results);

        // Lower is better: the company's size rank, with a 10x boost for an exact ticker match.
        // So typing "T" finds AT&T first, but "jp" still prefers JPMorgan over tiny "JP".
        long Score(string symbol)
        {
            long rank = ranks.TryGetValue(symbol, out var r) ? r : int.MaxValue;
            return symbol.Equals(query, StringComparison.OrdinalIgnoreCase) ? rank / 10 : rank;
        }
    }

    /// <summary>Runs an optional lookup, returning null instead of failing the request.</summary>
    private static async Task<T?> TryAsync<T>(Func<Task<T>> action) where T : class
    {
        try
        {
            return await action();
        }
        catch (MarketDataException)
        {
            return null;
        }
    }

    [HttpGet($"{Symbol}/profile")]
    public async Task<ActionResult<CompanyProfileDto>> Profile(string symbol, CancellationToken ct)
    {
        var profile = await marketData.GetProfileAsync(symbol.ToUpperInvariant(), ct);
        return profile is null ? NotFoundSymbol(symbol) : Ok(profile);
    }

    [HttpGet($"{Symbol}/metrics")]
    public async Task<ActionResult<KeyMetricsDto>> Metrics(string symbol, CancellationToken ct)
    {
        var metrics = await marketData.GetKeyMetricsAsync(symbol.ToUpperInvariant(), ct);
        return metrics is null ? NotFoundSymbol(symbol) : Ok(metrics);
    }

    [HttpGet($"{Symbol}/income-statement")]
    public async Task<ActionResult<IReadOnlyList<IncomeStatementDto>>> IncomeStatement(string symbol, CancellationToken ct) =>
        Ok(await marketData.GetIncomeStatementsAsync(symbol.ToUpperInvariant(), ct));

    [HttpGet($"{Symbol}/balance-sheet")]
    public async Task<ActionResult<IReadOnlyList<BalanceSheetDto>>> BalanceSheet(string symbol, CancellationToken ct) =>
        Ok(await marketData.GetBalanceSheetsAsync(symbol.ToUpperInvariant(), ct));

    [HttpGet($"{Symbol}/cash-flow")]
    public async Task<ActionResult<IReadOnlyList<CashFlowDto>>> CashFlow(string symbol, CancellationToken ct) =>
        Ok(await marketData.GetCashFlowsAsync(symbol.ToUpperInvariant(), ct));

    [HttpGet($"{Symbol}/peers")]
    public async Task<ActionResult<IReadOnlyList<PeerDto>>> Peers(string symbol, CancellationToken ct) =>
        Ok(await marketData.GetPeersAsync(symbol.ToUpperInvariant(), ct));

    [HttpGet($"{Symbol}/dividends")]
    public async Task<ActionResult<IReadOnlyList<DividendDto>>> Dividends(string symbol, CancellationToken ct) =>
        Ok(await marketData.GetDividendsAsync(symbol.ToUpperInvariant(), ct));

    /// <summary>Recent 10-K annual reports, straight from SEC EDGAR.</summary>
    [HttpGet($"{Symbol}/filings")]
    public async Task<ActionResult<IReadOnlyList<FilingDto>>> Filings(string symbol, CancellationToken ct) =>
        Ok(await filings.GetAnnualReportsAsync(symbol, 5, ct));

    private ObjectResult NotFoundSymbol(string symbol) =>
        Problem(title: "Unknown symbol", detail: $"No company found for '{symbol.ToUpperInvariant()}'.",
            statusCode: StatusCodes.Status404NotFound);
}
