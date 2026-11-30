namespace MarketLens.Api.Models;

/// <summary>
/// A company tracked locally. Rows are created on demand the first time a user
/// adds a symbol to a portfolio or comments on it, using data from the market provider.
/// </summary>
public class Stock
{
    public int Id { get; set; }
    public string Symbol { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal LastDividend { get; set; }
    public string Industry { get; set; } = string.Empty;
    public string Sector { get; set; } = string.Empty;
    public long MarketCap { get; set; }
    public string? LogoUrl { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<Comment> Comments { get; set; } = [];
    public List<PortfolioItem> PortfolioItems { get; set; } = [];
}
