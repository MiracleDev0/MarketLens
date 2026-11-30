using MarketLens.Api.Data;
using MarketLens.Api.Dtos;
using MarketLens.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MarketLens.Api.Repositories;

public interface IStockRepository
{
    Task<(List<Stock> Items, int TotalCount)> QueryAsync(StockQuery query, CancellationToken ct = default);
    Task<Stock?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Stock?> GetBySymbolAsync(string symbol, CancellationToken ct = default);
    Task<bool> SymbolExistsAsync(string symbol, int? excludingId = null, CancellationToken ct = default);
    Task AddAsync(Stock stock, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
    Task DeleteAsync(Stock stock, CancellationToken ct = default);
}

public class StockRepository(AppDbContext db) : IStockRepository
{
    public async Task<(List<Stock> Items, int TotalCount)> QueryAsync(StockQuery query, CancellationToken ct = default)
    {
        var stocks = db.Stocks.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Symbol))
            stocks = stocks.Where(s => s.Symbol.Contains(query.Symbol.Trim()));

        if (!string.IsNullOrWhiteSpace(query.CompanyName))
            stocks = stocks.Where(s => s.CompanyName.Contains(query.CompanyName.Trim()));

        stocks = (query.SortBy?.ToLowerInvariant(), query.IsDescending) switch
        {
            ("companyname", false) => stocks.OrderBy(s => s.CompanyName),
            ("companyname", true) => stocks.OrderByDescending(s => s.CompanyName),
            ("marketcap", false) => stocks.OrderBy(s => s.MarketCap),
            ("marketcap", true) => stocks.OrderByDescending(s => s.MarketCap),
            ("price", false) => stocks.OrderBy(s => s.Price),
            ("price", true) => stocks.OrderByDescending(s => s.Price),
            (_, true) => stocks.OrderByDescending(s => s.Symbol),
            _ => stocks.OrderBy(s => s.Symbol)
        };

        var total = await stocks.CountAsync(ct);
        var items = await stocks
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(ct);
        return (items, total);
    }

    public Task<Stock?> GetByIdAsync(int id, CancellationToken ct = default) =>
        db.Stocks.FirstOrDefaultAsync(s => s.Id == id, ct);

    public Task<Stock?> GetBySymbolAsync(string symbol, CancellationToken ct = default) =>
        db.Stocks.FirstOrDefaultAsync(s => s.Symbol == symbol, ct);

    public Task<bool> SymbolExistsAsync(string symbol, int? excludingId = null, CancellationToken ct = default) =>
        db.Stocks.AnyAsync(s => s.Symbol == symbol && (excludingId == null || s.Id != excludingId), ct);

    public async Task AddAsync(Stock stock, CancellationToken ct = default)
    {
        db.Stocks.Add(stock);
        await db.SaveChangesAsync(ct);
    }

    public Task SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);

    public async Task DeleteAsync(Stock stock, CancellationToken ct = default)
    {
        db.Stocks.Remove(stock);
        await db.SaveChangesAsync(ct);
    }
}
