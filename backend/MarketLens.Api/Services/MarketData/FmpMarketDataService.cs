using System.Net;
using System.Text.Json;
using MarketLens.Api.Dtos;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace MarketLens.Api.Services.MarketData;

/// <summary>
/// <see cref="IMarketDataService"/> backed by Financial Modeling Prep.
/// The API key stays on the server, and responses are cached in memory so
/// repeated page views don't burn through the provider's daily quota.
/// </summary>
public sealed class FmpMarketDataService(
    HttpClient http,
    IMemoryCache cache,
    IOptions<FmpOptions> options,
    ILogger<FmpMarketDataService> logger) : IMarketDataService
{
    private readonly FmpOptions _options = options.Value;

    public async Task<IReadOnlyList<SearchResultDto>> SearchAsync(string query, CancellationToken ct = default)
    {
        // search-symbol matches tickers ("AAPL"), search-name matches names ("Apple").
        var bySymbol = GetOptionalAsync("search-symbol", new() { ["query"] = query, ["limit"] = "10" }, ct);
        var byName = GetOptionalAsync("search-name", new() { ["query"] = query, ["limit"] = "10" }, ct);
        var results = await Task.WhenAll(bySymbol, byName);

        if (results.All(r => r is null))
        {
            // Both failed: surface the real reason (bad key, rate limit...).
            await GetAsync("search-symbol", new() { ["query"] = query, ["limit"] = "10" }, ct);
        }

        return results
            .Where(r => r is not null)
            .SelectMany(r => r!.Value.Items())
            .Select(item => new SearchResultDto(
                item.String("symbol"),
                item.String("name", "companyName"),
                item.String("currency"),
                item.String("exchange", "exchangeShortName"),
                item.String("exchangeFullName", "stockExchange")))
            .Where(r => r.Symbol.Length > 0)
            .DistinctBy(r => r.Symbol)
            // Exact ticker first, then primary US listings, then everything else (stable order within groups).
            .OrderByDescending(r => r.Symbol.Equals(query, StringComparison.OrdinalIgnoreCase))
            .ThenByDescending(r => UsExchanges.Contains(r.Exchange))
            .Take(20)
            .ToList();
    }

    private static readonly HashSet<string> UsExchanges = new(StringComparer.OrdinalIgnoreCase) { "NASDAQ", "NYSE", "AMEX" };

    public async Task<CompanyProfileDto?> GetProfileAsync(string symbol, CancellationToken ct = default)
    {
        var json = await GetAsync("profile", new() { ["symbol"] = symbol }, ct, TimeSpan.FromMinutes(10));
        if (json.FirstItem() is not { } p) return null;

        return new CompanyProfileDto(
            p.String("symbol"),
            p.String("companyName"),
            p.Decimal("price"),
            p.Decimal("change", "changes"),
            p.Decimal("changePercentage"),
            p.LongOrNull("marketCap", "mktCap") ?? 0,
            p.Decimal("beta"),
            p.Decimal("lastDividend", "lastDiv"),
            p.String("range"),
            p.String("currency"),
            p.String("exchange", "exchangeShortName"),
            p.String("industry"),
            p.String("sector"),
            p.String("country"),
            p.String("ceo"),
            p.String("website"),
            p.String("description"),
            p.StringOrNull("fullTimeEmployees"),
            p.StringOrNull("ipoDate"),
            p.StringOrNull("image"));
    }

    public async Task<KeyMetricsDto?> GetKeyMetricsAsync(string symbol, CancellationToken ct = default)
    {
        var parameters = new Dictionary<string, string?> { ["symbol"] = symbol };
        var metricsTask = GetOptionalAsync("key-metrics-ttm", parameters, ct);
        var ratiosTask = GetOptionalAsync("ratios-ttm", parameters, ct);
        await Task.WhenAll(metricsTask, ratiosTask);

        var km = metricsTask.Result?.FirstItem();
        var r = ratiosTask.Result?.FirstItem();
        if (km is null && r is null)
        {
            await GetAsync("key-metrics-ttm", parameters, ct); // throws the underlying error, if any
            return null;
        }

        var m = km ?? default;
        var ra = r ?? default;
        decimal? Pick(params (JsonElement source, string[] names)[] candidates) =>
            candidates.Where(c => c.source.ValueKind == JsonValueKind.Object)
                      .Select(c => c.source.DecimalOrNull(c.names))
                      .FirstOrDefault(v => v is not null);

        return new KeyMetricsDto(
            MarketCap: km?.LongOrNull("marketCap", "marketCapTTM"),
            EnterpriseValue: Pick((m, ["enterpriseValueTTM"])),
            PeRatio: Pick((ra, ["priceToEarningsRatioTTM", "peRatioTTM"]), (m, ["peRatioTTM"])),
            PriceToBook: Pick((ra, ["priceToBookRatioTTM"]), (m, ["pbRatioTTM", "ptbRatioTTM"])),
            EvToEbitda: Pick((m, ["evToEBITDATTM", "enterpriseValueOverEBITDATTM"])),
            CurrentRatio: Pick((m, ["currentRatioTTM"]), (ra, ["currentRatioTTM"])),
            DebtToEquity: Pick((ra, ["debtToEquityRatioTTM", "debtEquityRatioTTM"]), (m, ["debtToEquityTTM"])),
            ReturnOnEquity: Pick((m, ["returnOnEquityTTM", "roeTTM"]), (ra, ["returnOnEquityTTM"])),
            ReturnOnAssets: Pick((m, ["returnOnAssetsTTM"]), (ra, ["returnOnAssetsTTM"])),
            GrossMargin: Pick((ra, ["grossProfitMarginTTM"])),
            NetMargin: Pick((ra, ["netProfitMarginTTM"])),
            DividendYield: Pick((ra, ["dividendYieldTTM"]), (m, ["dividendYieldTTM"])),
            FreeCashFlowYield: Pick((m, ["freeCashFlowYieldTTM"])),
            BookValuePerShare: Pick((ra, ["bookValuePerShareTTM"]), (m, ["bookValuePerShareTTM"])),
            FreeCashFlowPerShare: Pick((ra, ["freeCashFlowPerShareTTM"]), (m, ["freeCashFlowPerShareTTM"])));
    }

    public async Task<IReadOnlyList<IncomeStatementDto>> GetIncomeStatementsAsync(string symbol, CancellationToken ct = default)
    {
        var json = await GetStatementAsync("income-statement", symbol, ct);
        return json.Items().Select(s =>
        {
            var revenue = s.Decimal("revenue");
            var grossProfit = s.Decimal("grossProfit");
            var operatingIncome = s.Decimal("operatingIncome");
            var netIncome = s.Decimal("netIncome");
            return new IncomeStatementDto(
                s.String("date"),
                s.String("fiscalYear", "calendarYear"),
                s.String("period"),
                revenue,
                s.Decimal("costOfRevenue"),
                grossProfit,
                s.Decimal("operatingExpenses"),
                operatingIncome,
                s.Decimal("incomeBeforeTax"),
                netIncome,
                s.Decimal("ebitda"),
                s.Decimal("eps"),
                s.Decimal("epsDiluted", "epsdiluted"),
                Ratio(grossProfit, revenue),
                Ratio(operatingIncome, revenue),
                Ratio(netIncome, revenue));
        }).ToList();
    }

    public async Task<IReadOnlyList<BalanceSheetDto>> GetBalanceSheetsAsync(string symbol, CancellationToken ct = default)
    {
        var json = await GetStatementAsync("balance-sheet-statement", symbol, ct);
        return json.Items().Select(s => new BalanceSheetDto(
            s.String("date"),
            s.String("fiscalYear", "calendarYear"),
            s.Decimal("cashAndCashEquivalents"),
            s.Decimal("totalCurrentAssets"),
            s.Decimal("propertyPlantEquipmentNet"),
            s.Decimal("goodwill"),
            s.Decimal("intangibleAssets"),
            s.Decimal("totalAssets"),
            s.Decimal("totalCurrentLiabilities"),
            s.Decimal("longTermDebt"),
            s.Decimal("totalDebt"),
            s.Decimal("totalLiabilities"),
            s.Decimal("retainedEarnings"),
            s.Decimal("totalStockholdersEquity", "totalEquity"))).ToList();
    }

    public async Task<IReadOnlyList<CashFlowDto>> GetCashFlowsAsync(string symbol, CancellationToken ct = default)
    {
        var json = await GetStatementAsync("cash-flow-statement", symbol, ct);
        return json.Items().Select(s => new CashFlowDto(
            s.String("date"),
            s.String("fiscalYear", "calendarYear"),
            s.Decimal("netIncome"),
            s.Decimal("stockBasedCompensation"),
            s.Decimal("operatingCashFlow", "netCashProvidedByOperatingActivities"),
            s.Decimal("capitalExpenditure"),
            s.Decimal("freeCashFlow"),
            s.Decimal("netCashProvidedByInvestingActivities", "netCashUsedForInvestingActivites"),
            s.Decimal("netCashProvidedByFinancingActivities", "netCashUsedProvidedByFinancingActivities"),
            s.Decimal("commonDividendsPaid", "netDividendsPaid", "dividendsPaid"),
            s.Decimal("commonStockRepurchased"),
            s.Decimal("netChangeInCash"))).ToList();
    }

    public async Task<IReadOnlyList<PeerDto>> GetPeersAsync(string symbol, CancellationToken ct = default)
    {
        var json = await GetAsync("stock-peers", new() { ["symbol"] = symbol }, ct);

        // Legacy shape: [{ "symbol": "AAPL", "peersList": ["MSFT", ...] }]
        if (json.FirstItem() is { } first && first.TryGetProperty("peersList", out var list))
        {
            return list.Items()
                .Select(p => new PeerDto(p.GetString() ?? "", "", null, null))
                .Where(p => p.Symbol.Length > 0)
                .ToList();
        }

        // Stable shape: [{ "symbol": "MSFT", "companyName": "...", "price": 1, "mktCap": 2 }]
        return json.Items()
            .Select(p => new PeerDto(
                p.String("symbol"),
                p.String("companyName", "name"),
                p.DecimalOrNull("price"),
                p.LongOrNull("mktCap", "marketCap")))
            .Where(p => p.Symbol.Length > 0 && !p.Symbol.Equals(symbol, StringComparison.OrdinalIgnoreCase))
            .Take(10)
            .ToList();
    }

    public async Task<IReadOnlyList<DividendDto>> GetDividendsAsync(string symbol, CancellationToken ct = default)
    {
        var json = await GetAsync("dividends", new() { ["symbol"] = symbol }, ct);

        // Legacy shape wraps the list: { "historical": [...] }
        var items = json.ValueKind == JsonValueKind.Object && json.TryGetProperty("historical", out var h) ? h : json;

        return items.Items()
            .Select(d => new DividendDto(
                d.String("date"),
                d.Decimal("adjDividend", "dividend"),
                d.DecimalOrNull("yield")))
            .Where(d => d.Date.Length > 0 && d.Dividend > 0)
            .OrderByDescending(d => d.Date, StringComparer.Ordinal)
            .Take(24)
            .OrderBy(d => d.Date, StringComparer.Ordinal)
            .ToList();
    }

    // ---------------------------------------------------------------------

    private Task<JsonElement> GetStatementAsync(string path, string symbol, CancellationToken ct) =>
        GetAsync(path, new()
        {
            ["symbol"] = symbol,
            ["period"] = "annual",
            ["limit"] = _options.StatementLimit.ToString()
        }, ct);

    private static decimal? Ratio(decimal numerator, decimal denominator) =>
        denominator == 0 ? null : Math.Round(numerator / denominator, 4);

    /// <summary>Like <see cref="GetAsync"/>, but returns null when the endpoint isn't on the current plan.</summary>
    private async Task<JsonElement?> GetOptionalAsync(string path, Dictionary<string, string?> query, CancellationToken ct)
    {
        try
        {
            return await GetAsync(path, query, ct);
        }
        catch (MarketDataException ex) when (ex.Error == MarketDataError.NotAvailable)
        {
            return null;
        }
    }

    private async Task<JsonElement> GetAsync(
        string path, Dictionary<string, string?> query, CancellationToken ct, TimeSpan? cacheFor = null)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            throw new MarketDataException(MarketDataError.NotConfigured,
                "Market data is not configured. Set the Fmp:ApiKey setting on the server.");
        }

        var relative = QueryHelpers.AddQueryString(path, query);
        var cacheKey = $"fmp:{relative.ToLowerInvariant()}";
        if (cache.TryGetValue(cacheKey, out JsonElement cached))
        {
            return cached;
        }

        var url = QueryHelpers.AddQueryString(relative, "apikey", _options.ApiKey);
        HttpResponseMessage response;
        string body;
        try
        {
            response = await http.GetAsync(url, ct);
            body = await response.Content.ReadAsStringAsync(ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            logger.LogWarning(ex, "FMP request to {Path} failed", path);
            throw new MarketDataException(MarketDataError.Upstream, "The market data provider could not be reached.", ex);
        }

        using (response)
        {
            if (!response.IsSuccessStatusCode)
            {
                throw Classify(response.StatusCode, body, path);
            }

            JsonElement json;
            try
            {
                using var doc = JsonDocument.Parse(body);
                json = doc.RootElement.Clone();
            }
            catch (JsonException)
            {
                // FMP answers some plan-restricted requests with a plain-text 200.
                throw Classify(HttpStatusCode.PaymentRequired, body, path);
            }

            if (json.ValueKind == JsonValueKind.Object && json.TryGetProperty("Error Message", out var error))
            {
                throw Classify(HttpStatusCode.BadRequest, error.GetString() ?? body, path);
            }

            cache.Set(cacheKey, json, cacheFor ?? TimeSpan.FromMinutes(_options.CacheMinutes));
            return json;
        }
    }

    private MarketDataException Classify(HttpStatusCode status, string body, string path)
    {
        var text = body.Length > 300 ? body[..300] : body;
        logger.LogWarning("FMP {Path} returned {Status}: {Body}", path, (int)status, text);

        if (text.Contains("Invalid API KEY", StringComparison.OrdinalIgnoreCase) || status == HttpStatusCode.Unauthorized)
            return new(MarketDataError.NotConfigured, "The market data provider rejected the server's API key.");

        if (text.Contains("Limit Reach", StringComparison.OrdinalIgnoreCase) || status == HttpStatusCode.TooManyRequests)
            return new(MarketDataError.RateLimited, "The market data provider's daily limit has been reached. Try again later.");

        if (status is HttpStatusCode.PaymentRequired or HttpStatusCode.Forbidden or HttpStatusCode.BadRequest
            || text.Contains("Premium", StringComparison.OrdinalIgnoreCase)
            || text.Contains("Restricted", StringComparison.OrdinalIgnoreCase)
            || text.Contains("subscription", StringComparison.OrdinalIgnoreCase))
            return new(MarketDataError.NotAvailable, "This data isn't available on the current market data plan.");

        return new(MarketDataError.Upstream, "The market data provider returned an error.");
    }
}
