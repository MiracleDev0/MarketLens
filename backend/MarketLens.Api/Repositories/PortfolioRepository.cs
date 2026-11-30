using MarketLens.Api.Data;
using MarketLens.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MarketLens.Api.Repositories;

public interface IPortfolioRepository
{
    Task<List<PortfolioItem>> GetForUserAsync(string userId, CancellationToken ct = default);
    Task<PortfolioItem?> FindAsync(string userId, string symbol, CancellationToken ct = default);
    Task AddAsync(PortfolioItem item, CancellationToken ct = default);
    Task RemoveAsync(PortfolioItem item, CancellationToken ct = default);
}

public class PortfolioRepository(AppDbContext db) : IPortfolioRepository
{
    public Task<List<PortfolioItem>> GetForUserAsync(string userId, CancellationToken ct = default) =>
        db.PortfolioItems.AsNoTracking()
            .Include(p => p.Stock)
            .Where(p => p.AppUserId == userId)
            .OrderByDescending(p => p.AddedAt)
            .ToListAsync(ct);

    public Task<PortfolioItem?> FindAsync(string userId, string symbol, CancellationToken ct = default) =>
        db.PortfolioItems
            .Include(p => p.Stock)
            .FirstOrDefaultAsync(p => p.AppUserId == userId && p.Stock.Symbol == symbol, ct);

    public async Task AddAsync(PortfolioItem item, CancellationToken ct = default)
    {
        db.PortfolioItems.Add(item);
        await db.SaveChangesAsync(ct);
    }

    public async Task RemoveAsync(PortfolioItem item, CancellationToken ct = default)
    {
        db.PortfolioItems.Remove(item);
        await db.SaveChangesAsync(ct);
    }
}
