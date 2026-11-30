using System.ComponentModel.DataAnnotations;

namespace MarketLens.Api.Dtos;

public record CommentDto(
    int Id,
    string Title,
    string Content,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    string CreatedBy,
    string Symbol);

public class CommentRequest
{
    [Required, StringLength(120, MinimumLength = 3)]
    public string Title { get; init; } = string.Empty;

    [Required, StringLength(2000, MinimumLength = 5)]
    public string Content { get; init; } = string.Empty;
}
