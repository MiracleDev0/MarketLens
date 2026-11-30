using MarketLens.Api.Data;
using MarketLens.Api.Dtos;
using MarketLens.Api.Mappers;
using MarketLens.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MarketLens.Api.Controllers;

/// <summary>
/// The locally tracked stock catalog. Reading is public; changes are admin-only,
/// since stocks are normally created automatically from market data.
/// </summary>
[ApiController]
[Route("api/stocks")]
[Produces("application/json")]
public class StocksController(IStockRepository stocks) : ControllerBase
{
    /// <summary>Lists stocks with filtering, sorting and paging.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<StockDto>>> GetAll([FromQuery] StockQuery query, CancellationToken ct)
    {
        var (items, total) = await stocks.QueryAsync(query, ct);
        return Ok(new PagedResult<StockDto>(items.Select(s => s.ToDto()).ToList(), query.PageNumber, query.PageSize, total));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<StockDto>> GetById(int id, CancellationToken ct)
    {
        var stock = await stocks.GetByIdAsync(id, ct);
        return stock is null ? NotFound() : Ok(stock.ToDto());
    }

    [HttpPost]
    [Authorize(Roles = AppRoles.Admin)]
    [ProducesResponseType<StockDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(UpsertStockRequest request, CancellationToken ct)
    {
        var stock = request.ToStock();
        if (await stocks.SymbolExistsAsync(stock.Symbol, ct: ct))
        {
            return SymbolConflict(stock.Symbol);
        }

        await stocks.AddAsync(stock, ct);
        return CreatedAtAction(nameof(GetById), new { id = stock.Id }, stock.ToDto());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<ActionResult<StockDto>> Update(int id, UpsertStockRequest request, CancellationToken ct)
    {
        var stock = await stocks.GetByIdAsync(id, ct);
        if (stock is null) return NotFound();

        if (await stocks.SymbolExistsAsync(StockMappers.NormalizeSymbol(request.Symbol), excludingId: id, ct))
        {
            return SymbolConflict(request.Symbol);
        }

        request.ApplyTo(stock);
        await stocks.SaveChangesAsync(ct);
        return Ok(stock.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = AppRoles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var stock = await stocks.GetByIdAsync(id, ct);
        if (stock is null) return NotFound();

        await stocks.DeleteAsync(stock, ct);
        return NoContent();
    }

    private ObjectResult SymbolConflict(string symbol) =>
        Problem(title: "Duplicate symbol", detail: $"A stock with symbol '{symbol.ToUpperInvariant()}' already exists.",
            statusCode: StatusCodes.Status409Conflict);
}
