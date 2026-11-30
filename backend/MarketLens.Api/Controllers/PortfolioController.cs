using MarketLens.Api.Dtos;
using MarketLens.Api.Extensions;
using MarketLens.Api.Mappers;
using MarketLens.Api.Models;
using MarketLens.Api.Repositories;
using MarketLens.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MarketLens.Api.Controllers;

/// <summary>The signed-in user's watchlist portfolio.</summary>
[ApiController]
[Authorize]
[Route("api/portfolio")]
[Produces("application/json")]
public class PortfolioController(IPortfolioRepository portfolio, IStockCatalog catalog) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PortfolioItemDto>>> Get(CancellationToken ct)
    {
        var items = await portfolio.GetForUserAsync(User.GetUserId(), ct);

        // Refresh stale prices (best-effort; the catalog keeps the saved values if the provider fails).
        var result = new List<PortfolioItemDto>(items.Count);
        foreach (var item in items)
        {
            var stock = item.Stock;
            if (catalog.IsStale(stock))
            {
                stock = await catalog.GetOrCreateAsync(stock.Symbol, ct) ?? stock;
            }
            result.Add(new PortfolioItemDto(stock.ToDto(), item.AddedAt));
        }
        return Ok(result);
    }

    /// <summary>Adds a symbol. Unknown symbols are looked up with the market data provider.</summary>
    [HttpPost]
    [ProducesResponseType<PortfolioItemDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Add(AddToPortfolioRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var symbol = StockMappers.NormalizeSymbol(request.Symbol);

        if (await portfolio.FindAsync(userId, symbol, ct) is not null)
        {
            return Problem(title: "Already in portfolio", detail: $"{symbol} is already in your portfolio.",
                statusCode: StatusCodes.Status409Conflict);
        }

        var stock = await catalog.GetOrCreateAsync(symbol, ct);
        if (stock is null)
        {
            return Problem(title: "Unknown symbol", detail: $"No company found for '{symbol}'.",
                statusCode: StatusCodes.Status404NotFound);
        }

        var item = new PortfolioItem { AppUserId = userId, StockId = stock.Id };
        await portfolio.AddAsync(item, ct);

        return StatusCode(StatusCodes.Status201Created, new PortfolioItemDto(stock.ToDto(), item.AddedAt));
    }

    [HttpDelete("{symbol}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Remove(string symbol, CancellationToken ct)
    {
        var item = await portfolio.FindAsync(User.GetUserId(), StockMappers.NormalizeSymbol(symbol), ct);
        if (item is null)
        {
            return Problem(title: "Not in portfolio", detail: $"{symbol.ToUpperInvariant()} is not in your portfolio.",
                statusCode: StatusCodes.Status404NotFound);
        }

        await portfolio.RemoveAsync(item, ct);
        return NoContent();
    }
}
