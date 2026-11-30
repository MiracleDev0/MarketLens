using MarketLens.Api.Dtos;

namespace MarketLens.Api.Services.MarketData;

/// <summary>Company and financial data from an external market data provider.</summary>
public interface IMarketDataService
{
    Task<IReadOnlyList<SearchResultDto>> SearchAsync(string query, CancellationToken ct = default);

    /// <returns>The profile, or <c>null</c> if the symbol is unknown.</returns>
    Task<CompanyProfileDto?> GetProfileAsync(string symbol, CancellationToken ct = default);

    Task<KeyMetricsDto?> GetKeyMetricsAsync(string symbol, CancellationToken ct = default);
    Task<IReadOnlyList<IncomeStatementDto>> GetIncomeStatementsAsync(string symbol, CancellationToken ct = default);
    Task<IReadOnlyList<BalanceSheetDto>> GetBalanceSheetsAsync(string symbol, CancellationToken ct = default);
    Task<IReadOnlyList<CashFlowDto>> GetCashFlowsAsync(string symbol, CancellationToken ct = default);
    Task<IReadOnlyList<PeerDto>> GetPeersAsync(string symbol, CancellationToken ct = default);
    Task<IReadOnlyList<DividendDto>> GetDividendsAsync(string symbol, CancellationToken ct = default);
}

/// <summary>Annual report (10-K) filings.</summary>
public interface IFilingsService
{
    Task<IReadOnlyList<FilingDto>> GetAnnualReportsAsync(string symbol, int count = 5, CancellationToken ct = default);

    /// <summary>US tickers mapped to a popularity rank (0 = largest company); used to order search results.</summary>
    Task<IReadOnlyDictionary<string, int>> GetTickerRanksAsync(CancellationToken ct = default);

    /// <summary>Exchange-listed US companies whose ticker or name matches, largest first.</summary>
    Task<IReadOnlyList<SearchResultDto>> SearchCompaniesAsync(string query, int limit = 5, CancellationToken ct = default);
}
