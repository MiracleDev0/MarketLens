namespace MarketLens.Api.Models;

/// <summary>Join entity for the many-to-many relationship between users and stocks.</summary>
public class PortfolioItem
{
    public string AppUserId { get; set; } = string.Empty;
    public AppUser AppUser { get; set; } = null!;

    public int StockId { get; set; }
    public Stock Stock { get; set; } = null!;

    public DateTime AddedAt { get; set; } = DateTime.UtcNow;
}
