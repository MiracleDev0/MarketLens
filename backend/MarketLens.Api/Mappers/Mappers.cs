using MarketLens.Api.Dtos;
using MarketLens.Api.Models;

namespace MarketLens.Api.Mappers;

public static class StockMappers
{
    public static StockDto ToDto(this Stock s) =>
        new(s.Id, s.Symbol, s.CompanyName, s.Price, s.LastDividend, s.Industry, s.Sector, s.MarketCap, s.LogoUrl, s.UpdatedAt);

    public static Stock ToStock(this UpsertStockRequest r)
    {
        var stock = new Stock();
        r.ApplyTo(stock);
        return stock;
    }

    public static void ApplyTo(this UpsertStockRequest r, Stock stock)
    {
        stock.Symbol = NormalizeSymbol(r.Symbol);
        stock.CompanyName = r.CompanyName.Trim();
        stock.Price = r.Price;
        stock.LastDividend = r.LastDividend;
        stock.Industry = r.Industry.Trim();
        stock.Sector = r.Sector.Trim();
        stock.MarketCap = r.MarketCap;
        stock.LogoUrl = r.LogoUrl;
        stock.UpdatedAt = DateTime.UtcNow;
    }

    public static void ApplyProfile(this Stock stock, CompanyProfileDto p)
    {
        stock.Symbol = NormalizeSymbol(p.Symbol);
        stock.CompanyName = Truncate(p.CompanyName, 200);
        stock.Price = p.Price;
        stock.LastDividend = p.LastDividend;
        stock.Industry = Truncate(p.Industry, 100);
        stock.Sector = Truncate(p.Sector, 100);
        stock.MarketCap = p.MarketCap;
        stock.LogoUrl = p.LogoUrl is { Length: <= 500 } ? p.LogoUrl : null;
        stock.UpdatedAt = DateTime.UtcNow;
    }

    public static string NormalizeSymbol(string symbol) => symbol.Trim().ToUpperInvariant();

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max];
}

public static class CommentMappers
{
    public static CommentDto ToDto(this Comment c) =>
        new(c.Id, c.Title, c.Content, c.CreatedAt, c.UpdatedAt, c.AppUser?.UserName ?? "unknown", c.Stock?.Symbol ?? "");
}
