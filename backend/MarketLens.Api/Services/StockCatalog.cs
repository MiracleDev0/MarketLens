using MarketLens.Api.Mappers;
using MarketLens.Api.Models;
using MarketLens.Api.Repositories;
using MarketLens.Api.Services.MarketData;

namespace MarketLens.Api.Services;

/// <summary>
/// Finds a stock in the local database, creating it from market data the first
/// time it's needed (when someone adds it to a portfolio or comments on it).
/// </summary>
public interface IStockCatalog
{
    /// <returns>The stock, or <c>null</c> if the symbol is unknown to the market data provider.</returns>
    Task<Stock?> GetOrCreateAsync(string symbol, CancellationToken ct = default);

    /// <summary>True when the stored price is old enough to refresh from the provider.</summary>
    bool IsStale(Stock stock);
}

public sealed class StockCatalog(IStockRepository stocks, IMarketDataService marketData) : IStockCatalog
{
    private static readonly TimeSpan RefreshAfter = TimeSpan.FromHours(12);

    public bool IsStale(Stock stock) => DateTime.UtcNow - stock.UpdatedAt > RefreshAfter;

    public async Task<Stock?> GetOrCreateAsync(string symbol, CancellationToken ct = default)
    {
        symbol = StockMappers.NormalizeSymbol(symbol);
        var stock = await stocks.GetBySymbolAsync(symbol, ct);

        if (stock is not null)
        {
            // Opportunistically refresh stale prices, but never fail because of it.
            if (IsStale(stock))
            {
                try
                {
                    if (await marketData.GetProfileAsync(symbol, ct) is { } fresh)
                    {
                        stock.ApplyProfile(fresh);
                        await stocks.SaveChangesAsync(ct);
                    }
                }
                catch (MarketDataException) { }
            }
            return stock;
        }

        var profile = await marketData.GetProfileAsync(symbol, ct);
        if (profile is null || string.IsNullOrWhiteSpace(profile.Symbol))
        {
            return null;
        }

        stock = new Stock();
        stock.ApplyProfile(profile);
        await stocks.AddAsync(stock, ct);
        return stock;
    }
}
