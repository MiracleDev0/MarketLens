using System.ComponentModel.DataAnnotations;

namespace MarketLens.Api.Dtos;

public record PortfolioItemDto(StockDto Stock, DateTime AddedAt);

public class AddToPortfolioRequest
{
    [Required, StringLength(16, MinimumLength = 1)]
    public string Symbol { get; init; } = string.Empty;
}
