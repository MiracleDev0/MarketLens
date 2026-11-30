using MarketLens.Api.Data;
using MarketLens.Api.Dtos;
using MarketLens.Api.Services.MarketData;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace MarketLens.Api.Tests.Infrastructure;

/// <summary>
/// Hosts the real API in memory, with SQLite instead of SQL Server and a fake
/// market data provider, so tests are fast and need no external services.
/// </summary>
public sealed class MarketLensFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:DefaultConnection", "unused");
        builder.UseSetting("Database:MigrateOnStartup", "false");
        builder.UseSetting("Jwt:SigningKey", "test-signing-key-that-is-long-enough-1234567890");
        builder.UseSetting("RateLimiting:AuthPerMinute", "1000");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll(typeof(IDbContextOptionsConfiguration<AppDbContext>));
            _connection.Open();
            services.AddDbContext<AppDbContext>(o => o.UseSqlite(_connection));

            services.RemoveAll<IMarketDataService>();
            services.AddSingleton<IMarketDataService, FakeMarketData>();
            services.RemoveAll<IFilingsService>();
            services.AddSingleton<IFilingsService, FakeMarketData>();
        });
    }

    protected override void ConfigureClient(HttpClient client)
    {
        base.ConfigureClient(client);
        using var scope = Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreated();
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _connection.Dispose();
    }
}

/// <summary>Knows two companies, AAPL and MSFT; everything else is "unknown".</summary>
internal sealed class FakeMarketData : IMarketDataService, IFilingsService
{
    private static readonly Dictionary<string, string> Known = new()
    {
        ["AAPL"] = "Apple Inc.",
        ["MSFT"] = "Microsoft Corporation"
    };

    public Task<CompanyProfileDto?> GetProfileAsync(string symbol, CancellationToken ct = default) =>
        Task.FromResult(Known.TryGetValue(symbol.ToUpperInvariant(), out var name)
            ? new CompanyProfileDto(symbol.ToUpperInvariant(), name, 100m, 1m, 1m, 1_000_000, 1m, 0.5m, "", "USD",
                "NASDAQ", "Tech", "Technology", "US", "", "", "", null, null, null)
            : null);

    public Task<IReadOnlyList<SearchResultDto>> SearchAsync(string query, CancellationToken ct = default)
    {
        // "micro" mimics the real provider: small companies only, Microsoft missing.
        if (query.Equals("micro", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult<IReadOnlyList<SearchResultDto>>([
                new("ZZZZ.X", "Micro Foreign Ltd", "EUR", "XETRA", "XETRA"),
                new("MLGO", "MicroAlgo Inc.", "USD", "NASDAQ", "NASDAQ"),
            ]);
        }

        return Task.FromResult<IReadOnlyList<SearchResultDto>>(Known
            .Where(k => k.Key.StartsWith(query, StringComparison.OrdinalIgnoreCase))
            .Select(k => new SearchResultDto(k.Key, k.Value, "USD", "NASDAQ", "NASDAQ"))
            .ToList());
    }

    public Task<IReadOnlyList<SearchResultDto>> SearchCompaniesAsync(string query, int limit = 5, CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<SearchResultDto>>(query.Equals("micro", StringComparison.OrdinalIgnoreCase)
            ? [new("MSFT", "Microsoft Corp", "USD", "NASDAQ", "NASDAQ"), new("MLGO", "Microalgo Inc.", "USD", "NASDAQ", "NASDAQ")]
            : []);

    public Task<IReadOnlyDictionary<string, int>> GetTickerRanksAsync(CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyDictionary<string, int>>(new Dictionary<string, int>
        {
            ["AAPL"] = 0,
            ["MSFT"] = 1,
            ["MLGO"] = 5604
        });

    public Task<KeyMetricsDto?> GetKeyMetricsAsync(string symbol, CancellationToken ct = default) =>
        throw new MarketDataException(MarketDataError.NotAvailable, "Not on plan");

    public Task<IReadOnlyList<IncomeStatementDto>> GetIncomeStatementsAsync(string symbol, CancellationToken ct = default) =>
        throw new MarketDataException(MarketDataError.NotConfigured, "No key");

    public Task<IReadOnlyList<BalanceSheetDto>> GetBalanceSheetsAsync(string symbol, CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<BalanceSheetDto>>([]);

    public Task<IReadOnlyList<CashFlowDto>> GetCashFlowsAsync(string symbol, CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<CashFlowDto>>([]);

    public Task<IReadOnlyList<PeerDto>> GetPeersAsync(string symbol, CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<PeerDto>>([]);

    public Task<IReadOnlyList<DividendDto>> GetDividendsAsync(string symbol, CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<DividendDto>>([]);

    public Task<IReadOnlyList<FilingDto>> GetAnnualReportsAsync(string symbol, int count = 5, CancellationToken ct = default) =>
        Task.FromResult<IReadOnlyList<FilingDto>>([]);
}
