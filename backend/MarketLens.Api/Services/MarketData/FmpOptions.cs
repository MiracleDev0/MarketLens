namespace MarketLens.Api.Services.MarketData;

public class FmpOptions
{
    public const string SectionName = "Fmp";

    /// <summary>Financial Modeling Prep "stable" API. Keep the trailing slash.</summary>
    public string BaseUrl { get; set; } = "https://financialmodelingprep.com/stable/";

    /// <summary>Set with user secrets or the <c>Fmp__ApiKey</c> environment variable. Never commit it.</summary>
    public string? ApiKey { get; set; }

    /// <summary>How long successful responses are cached, to save the daily request quota.</summary>
    public int CacheMinutes { get; set; } = 60;

    /// <summary>Number of annual statements to request (the free plan allows up to 5).</summary>
    public int StatementLimit { get; set; } = 5;
}

public class SecOptions
{
    public const string SectionName = "Sec";

    public string BaseUrl { get; set; } = "https://data.sec.gov/";
    public string TickerMapUrl { get; set; } = "https://www.sec.gov/files/company_tickers_exchange.json";

    /// <summary>
    /// SEC asks automated clients to identify themselves. Put your app name and a
    /// contact address here in production (see https://www.sec.gov/os/accessing-edgar-data).
    /// </summary>
    public string UserAgent { get; set; } = "MarketLens/1.0 marketlens@example.com";
}
