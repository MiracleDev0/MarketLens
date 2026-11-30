using MarketLens.Api.Data;
using MarketLens.Api.Dtos;
using MarketLens.Api.Extensions;
using MarketLens.Api.Mappers;
using MarketLens.Api.Models;
using MarketLens.Api.Repositories;
using MarketLens.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MarketLens.Api.Controllers;

/// <summary>Community notes on a company. Anyone can read; signed-in users can post and manage their own.</summary>
[ApiController]
[Route("api/comments")]
[Produces("application/json")]
public class CommentsController(ICommentRepository comments, IStockCatalog catalog) : ControllerBase
{
    [HttpGet("{symbol}")]
    public async Task<ActionResult<IReadOnlyList<CommentDto>>> GetForSymbol(string symbol, CancellationToken ct)
    {
        var list = await comments.GetForSymbolAsync(StockMappers.NormalizeSymbol(symbol), ct);
        return Ok(list.Select(c => c.ToDto()).ToList());
    }

    [Authorize]
    [HttpPost("{symbol}")]
    [ProducesResponseType<CommentDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create(string symbol, CommentRequest request, CancellationToken ct)
    {
        var stock = await catalog.GetOrCreateAsync(symbol, ct);
        if (stock is null)
        {
            return Problem(title: "Unknown symbol", detail: $"No company found for '{symbol.ToUpperInvariant()}'.",
                statusCode: StatusCodes.Status404NotFound);
        }

        var comment = new Comment
        {
            Title = request.Title.Trim(),
            Content = request.Content.Trim(),
            StockId = stock.Id,
            AppUserId = User.GetUserId()
        };
        await comments.AddAsync(comment, ct);

        var saved = await comments.GetByIdAsync(comment.Id, ct);
        return StatusCode(StatusCodes.Status201Created, saved!.ToDto());
    }

    [Authorize]
    [HttpPut("{id:int}")]
    [ProducesResponseType<CommentDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Update(int id, CommentRequest request, CancellationToken ct)
    {
        var comment = await comments.GetByIdAsync(id, ct);
        if (comment is null) return NotFound();
        if (!CanModify(comment)) return Forbid();

        comment.Title = request.Title.Trim();
        comment.Content = request.Content.Trim();
        comment.UpdatedAt = DateTime.UtcNow;
        await comments.SaveChangesAsync(ct);

        return Ok(comment.ToDto());
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var comment = await comments.GetByIdAsync(id, ct);
        if (comment is null) return NotFound();
        if (!CanModify(comment)) return Forbid();

        await comments.DeleteAsync(comment, ct);
        return NoContent();
    }

    /// <summary>Authors can edit their own comments; admins can moderate any.</summary>
    private bool CanModify(Comment comment) =>
        comment.AppUserId == User.GetUserId() || User.IsInRole(AppRoles.Admin);
}
