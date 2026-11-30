using System.ComponentModel.DataAnnotations;

namespace MarketLens.Api.Services.Auth;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required]
    public string Issuer { get; set; } = "MarketLens";

    [Required]
    public string Audience { get; set; } = "MarketLens";

    /// <summary>HMAC-SHA256 signing key. Must be at least 32 characters. Never commit a real one.</summary>
    [Required, MinLength(32)]
    public string SigningKey { get; set; } = string.Empty;

    [Range(5, 60 * 24 * 30)]
    public int ExpiryMinutes { get; set; } = 60 * 24 * 7;
}
