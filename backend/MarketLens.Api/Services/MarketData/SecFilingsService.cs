using System.Text.Json;
using MarketLens.Api.Dtos;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace MarketLens.Api.Services.MarketData;

/// <summary>
/// Looks up 10-K annual reports directly from SEC EDGAR, which is free and needs no API key.
/// </summary>
public sealed class SecFilingsService(
    HttpClient http,
    IMemoryCache cache,
    IOptions<SecOptions> options,
    ILogger<SecFilingsService> logger) : IFilingsService
{
    private const string TickerMapCacheKey = "sec:tickers";

    public async Task<IReadOnlyList<FilingDto>> GetAnnualReportsAsync(string symbol, int count = 5, CancellationToken ct = default)
    {
        var tickers = await GetTickerMapAsync(ct);
        if (!tickers.TryGetValue(symbol.ToUpperInvariant(), out var entry))
        {
            return []; // not an SEC registrant (e.g. a foreign listing)
        }
        var cik = entry.Cik;

        var submissions = await GetJsonAsync($"submissions/CIK{cik:D10}.json", $"sec:sub:{cik}", TimeSpan.FromHours(6), ct);
        if (!submissions.TryGetProperty("filings", out var filings) || !filings.TryGetProperty("recent", out var recent))
        {
            return [];
        }

        var forms = recent.GetProperty("form");
        var dates = recent.GetProperty("filingDate");
        var accessions = recent.GetProperty("accessionNumber");
        var documents = recent.GetProperty("primaryDocument");

        var results = new List<FilingDto>();
        for (var i = 0; i < forms.GetArrayLength() && results.Count < count; i++)
        {
            if (forms[i].GetString() != "10-K") continue;

            var accession = accessions[i].GetString()!.Replace("-", "");
            var link = $"https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/{documents[i].GetString()}";
            results.Add(new FilingDto("10-K", dates[i].GetString() ?? "", link));
        }
        return results;
    }

    public async Task<IReadOnlyDictionary<string, int>> GetTickerRanksAsync(CancellationToken ct = default)
    {
        var map = await GetTickerMapAsync(ct);
        return map.ToDictionary(kv => kv.Key, kv => kv.Value.Rank, StringComparer.OrdinalIgnoreCase);
    }

    public async Task<IReadOnlyList<SearchResultDto>> SearchCompaniesAsync(string query, int limit = 5, CancellationToken ct = default)
    {
        var q = Normalize(query);
        if (q.Length == 0) return [];

        var map = await GetTickerMapAsync(ct);
        return map
            .Where(kv => kv.Key.StartsWith(query.Trim(), StringComparison.OrdinalIgnoreCase)
                         || kv.Value.SearchWords.Any(w => w.StartsWith(q, StringComparison.Ordinal))
                         || kv.Value.SearchName.StartsWith(q, StringComparison.Ordinal))
            .OrderBy(kv => kv.Value.Rank)
            .Take(limit)
            .Select(kv => new SearchResultDto(kv.Key, kv.Value.Name, "USD", kv.Value.Exchange, kv.Value.Exchange))
            .ToList();
    }

    private sealed record SecCompany(long Cik, int Rank, string Name, string Exchange, string SearchName, string[] SearchWords);

    private async Task<Dictionary<string, SecCompany>> GetTickerMapAsync(CancellationToken ct)
    {
        if (cache.TryGetValue(TickerMapCacheKey, out Dictionary<string, SecCompany>? map) && map is not null)
        {
            return map;
        }

        // Shape: { "fields": ["cik","name","ticker","exchange"], "data": [[320193,"Apple Inc.","AAPL","Nasdaq"], ...] }
        // SEC lists companies roughly from largest to smallest, so the position is a useful popularity rank.
        var json = await GetJsonAsync(options.Value.TickerMapUrl, null, null, ct);
        map = new Dictionary<string, SecCompany>(StringComparer.OrdinalIgnoreCase);
        var rank = 0;
        foreach (var row in json.GetProperty("data").EnumerateArray())
        {
            var ticker = row[2].GetString();
            var exchange = row[3].ValueKind == JsonValueKind.String ? row[3].GetString() : null;
            if (ticker is null || string.IsNullOrEmpty(exchange) || exchange == "OTC")
            {
                continue; // skip over-the-counter and unlisted entries
            }

            var name = PrettifyName(row[1].GetString() ?? ticker);
            var words = name.Split([' ', '-', '.', ',', '&', '/'], StringSplitOptions.RemoveEmptyEntries)
                            .Select(Normalize).Where(w => w.Length > 0).ToArray();
            map.TryAdd(ticker, new SecCompany(row[0].GetInt64(), rank++, name, exchange.ToUpperInvariant(), Normalize(name), words));
        }

        cache.Set(TickerMapCacheKey, map, TimeSpan.FromHours(24));
        return map;
    }

    /// <summary>"Coca-Cola" → "cocacola", so punctuation and case don't matter when matching.</summary>
    private static string Normalize(string s) =>
        new(s.Where(char.IsLetterOrDigit).Select(char.ToLowerInvariant).ToArray());

    /// <summary>SEC often stores names in capitals ("MICROSOFT CORP"); show them as "Microsoft Corp".</summary>
    private static string PrettifyName(string name)
    {
        if (name.Any(char.IsLower)) return name;
        return System.Globalization.CultureInfo.InvariantCulture.TextInfo.ToTitleCase(name.ToLowerInvariant());
    }

    private async Task<JsonElement> GetJsonAsync(string url, string? cacheKey, TimeSpan? ttl, CancellationToken ct)
    {
        if (cacheKey is not null && cache.TryGetValue(cacheKey, out JsonElement cached))
        {
            return cached;
        }

        try
        {
            using var response = await http.GetAsync(url, ct);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("SEC request {Url} returned {Status}", url, (int)response.StatusCode);
                throw new MarketDataException(MarketDataError.Upstream, "SEC EDGAR returned an error.");
            }

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            var json = doc.RootElement.Clone();
            if (cacheKey is not null) cache.Set(cacheKey, json, ttl ?? TimeSpan.FromHours(1));
            return json;
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException || ex is TaskCanceledException && !ct.IsCancellationRequested)
        {
            logger.LogWarning(ex, "SEC request {Url} failed", url);
            throw new MarketDataException(MarketDataError.Upstream, "SEC EDGAR could not be reached.", ex);
        }
    }
}
