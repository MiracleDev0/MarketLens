using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace MarketLens.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    /// <summary>The signed-in user's id (the JWT <c>sub</c> claim).</summary>
    public static string GetUserId(this ClaimsPrincipal user) =>
        user.FindFirstValue(JwtRegisteredClaimNames.Sub)
        ?? throw new InvalidOperationException("The current principal has no 'sub' claim.");
}
