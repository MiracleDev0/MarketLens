namespace MarketLens.Api.Dtos;

// These DTOs are MarketLens's own contract. The FMP service maps the provider's
// JSON into them, so the frontend never depends on the provider's field names.

public record SearchResultDto(string Symbol, string Name, string Currency, string Exchange, string ExchangeFullName);

public record CompanyProfileDto(
    string Symbol,
    string CompanyName,
    decimal Price,
    decimal Change,
    decimal ChangePercentage,
    long MarketCap,
    decimal Beta,
    decimal LastDividend,
    string Range,
    string Currency,
    string Exchange,
    string Industry,
    string Sector,
    string Country,
    string Ceo,
    string Website,
    string Description,
    string? FullTimeEmployees,
    string? IpoDate,
    string? LogoUrl);

public record KeyMetricsDto(
    long? MarketCap,
    decimal? EnterpriseValue,
    decimal? PeRatio,
    decimal? PriceToBook,
    decimal? EvToEbitda,
    decimal? CurrentRatio,
    decimal? DebtToEquity,
    decimal? ReturnOnEquity,
    decimal? ReturnOnAssets,
    decimal? GrossMargin,
    decimal? NetMargin,
    decimal? DividendYield,
    decimal? FreeCashFlowYield,
    decimal? BookValuePerShare,
    decimal? FreeCashFlowPerShare);

public record IncomeStatementDto(
    string Date,
    string FiscalYear,
    string Period,
    decimal Revenue,
    decimal CostOfRevenue,
    decimal GrossProfit,
    decimal OperatingExpenses,
    decimal OperatingIncome,
    decimal IncomeBeforeTax,
    decimal NetIncome,
    decimal Ebitda,
    decimal Eps,
    decimal EpsDiluted,
    decimal? GrossMargin,
    decimal? OperatingMargin,
    decimal? NetMargin);

public record BalanceSheetDto(
    string Date,
    string FiscalYear,
    decimal CashAndEquivalents,
    decimal TotalCurrentAssets,
    decimal PropertyPlantEquipment,
    decimal Goodwill,
    decimal IntangibleAssets,
    decimal TotalAssets,
    decimal TotalCurrentLiabilities,
    decimal LongTermDebt,
    decimal TotalDebt,
    decimal TotalLiabilities,
    decimal RetainedEarnings,
    decimal TotalEquity);

public record CashFlowDto(
    string Date,
    string FiscalYear,
    decimal NetIncome,
    decimal StockBasedCompensation,
    decimal OperatingCashFlow,
    decimal CapitalExpenditure,
    decimal FreeCashFlow,
    decimal InvestingCashFlow,
    decimal FinancingCashFlow,
    decimal DividendsPaid,
    decimal StockRepurchased,
    decimal NetChangeInCash);

public record PeerDto(string Symbol, string CompanyName, decimal? Price, long? MarketCap);

public record FilingDto(string FormType, string FilingDate, string Link);

public record DividendDto(string Date, decimal Dividend, decimal? Yield);
