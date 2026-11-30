using System.ComponentModel.DataAnnotations;

namespace MarketLens.Api.Dtos;

public class RegisterRequest
{
    [Required, StringLength(32, MinimumLength = 3)]
    [RegularExpression("^[a-zA-Z0-9_.-]+$", ErrorMessage = "Username may only contain letters, numbers, '.', '_' and '-'.")]
    public string Username { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(254)]
    public string Email { get; init; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 8)]
    public string Password { get; init; } = string.Empty;
}

public class LoginRequest
{
    /// <summary>Username or email address.</summary>
    [Required]
    public string Login { get; init; } = string.Empty;

    [Required]
    public string Password { get; init; } = string.Empty;
}

public record UserDto(string Id, string Username, string Email, IReadOnlyList<string> Roles);

public record AuthResponse(UserDto User, string Token, DateTime ExpiresAt);
