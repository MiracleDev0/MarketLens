using System.ComponentModel.DataAnnotations;

namespace MarketLens.Api.Dtos;

public record StockDto(
    int Id,
    string Symbol,
    string CompanyName,
    decimal Price,
    decimal LastDividend,
    string Industry,
    string Sector,
    long MarketCap,
    string? LogoUrl,
    DateTime UpdatedAt);

public class UpsertStockRequest
{
    [Required, StringLength(16, MinimumLength = 1)]
    public string Symbol { get; init; } = string.Empty;

    [Required, StringLength(200)]
    public string CompanyName { get; init; } = string.Empty;

    [Range(0, 10_000_000)]
    public decimal Price { get; init; }

    [Range(0, 10_000)]
    public decimal LastDividend { get; init; }

    [StringLength(100)]
    public string Industry { get; init; } = string.Empty;

    [StringLength(100)]
    public string Sector { get; init; } = string.Empty;

    [Range(0, long.MaxValue)]
    public long MarketCap { get; init; }

    [Url, StringLength(500)]
    public string? LogoUrl { get; init; }
}

/// <summary>Filtering, sorting and paging options for <c>GET /api/stocks</c>.</summary>
public class StockQuery
{
    public string? Symbol { get; init; }
    public string? CompanyName { get; init; }

    /// <summary>One of: symbol, companyName, marketCap, price.</summary>
    public string? SortBy { get; init; }
    public bool IsDescending { get; init; }

    [Range(1, int.MaxValue)]
    public int PageNumber { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}

public record PagedResult<T>(IReadOnlyList<T> Items, int PageNumber, int PageSize, int TotalCount);
