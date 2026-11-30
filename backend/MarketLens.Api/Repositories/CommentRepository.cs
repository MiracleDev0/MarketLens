using MarketLens.Api.Data;
using MarketLens.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MarketLens.Api.Repositories;

public interface ICommentRepository
{
    Task<List<Comment>> GetForSymbolAsync(string symbol, CancellationToken ct = default);
    Task<Comment?> GetByIdAsync(int id, CancellationToken ct = default);
    Task AddAsync(Comment comment, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
    Task DeleteAsync(Comment comment, CancellationToken ct = default);
}

public class CommentRepository(AppDbContext db) : ICommentRepository
{
    public Task<List<Comment>> GetForSymbolAsync(string symbol, CancellationToken ct = default) =>
        db.Comments.AsNoTracking()
            .Include(c => c.AppUser)
            .Include(c => c.Stock)
            .Where(c => c.Stock.Symbol == symbol)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync(ct);

    public Task<Comment?> GetByIdAsync(int id, CancellationToken ct = default) =>
        db.Comments
            .Include(c => c.AppUser)
            .Include(c => c.Stock)
            .FirstOrDefaultAsync(c => c.Id == id, ct);

    public async Task AddAsync(Comment comment, CancellationToken ct = default)
    {
        db.Comments.Add(comment);
        await db.SaveChangesAsync(ct);
    }

    public Task SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);

    public async Task DeleteAsync(Comment comment, CancellationToken ct = default)
    {
        db.Comments.Remove(comment);
        await db.SaveChangesAsync(ct);
    }
}
