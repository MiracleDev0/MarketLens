using MarketLens.Api.Data;
using MarketLens.Api.Dtos;
using MarketLens.Api.Extensions;
using MarketLens.Api.Models;
using MarketLens.Api.Services.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MarketLens.Api.Controllers;

[ApiController]
[Route("api/account")]
[Produces("application/json")]
public class AccountController(
    UserManager<AppUser> userManager,
    SignInManager<AppUser> signInManager,
    ITokenService tokenService) : ControllerBase
{
    /// <summary>Creates an account and returns a JWT for it.</summary>
    [HttpPost("register")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var user = new AppUser { UserName = request.Username.Trim(), Email = request.Email.Trim() };

        var created = await userManager.CreateAsync(user, request.Password);
        if (!created.Succeeded)
        {
            return IdentityProblem(created);
        }

        var roleResult = await userManager.AddToRoleAsync(user, AppRoles.User);
        if (!roleResult.Succeeded)
        {
            await userManager.DeleteAsync(user);
            return IdentityProblem(roleResult);
        }

        return StatusCode(StatusCodes.Status201Created, await CreateAuthResponse(user));
    }

    /// <summary>Signs in with a username or email address.</summary>
    [HttpPost("login")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var login = request.Login.Trim();
        var user = login.Contains('@')
            ? await userManager.FindByEmailAsync(login)
            : await userManager.FindByNameAsync(login);

        // Same message either way, so the endpoint can't be used to discover accounts.
        if (user is null)
        {
            return InvalidCredentials();
        }

        var result = await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (result.IsLockedOut)
        {
            return Problem(
                title: "Account temporarily locked",
                detail: "Too many failed sign-in attempts. Try again in a few minutes.",
                statusCode: StatusCodes.Status423Locked);
        }

        return result.Succeeded ? Ok(await CreateAuthResponse(user)) : InvalidCredentials();
    }

    /// <summary>Returns the signed-in user.</summary>
    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType<UserDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Me()
    {
        var user = await userManager.FindByIdAsync(User.GetUserId());
        if (user is null)
        {
            return Unauthorized();
        }

        var roles = await userManager.GetRolesAsync(user);
        return Ok(new UserDto(user.Id, user.UserName!, user.Email!, roles.ToList()));
    }

    private async Task<AuthResponse> CreateAuthResponse(AppUser user)
    {
        var roles = await userManager.GetRolesAsync(user);
        var (token, expiresAt) = tokenService.CreateToken(user, roles);
        return new AuthResponse(new UserDto(user.Id, user.UserName!, user.Email!, roles.ToList()), token, expiresAt);
    }

    private ObjectResult InvalidCredentials() => Problem(
        title: "Invalid credentials",
        detail: "The username, email or password is incorrect.",
        statusCode: StatusCodes.Status401Unauthorized);

    private IActionResult IdentityProblem(IdentityResult result)
    {
        foreach (var error in result.Errors)
        {
            var field = error.Code switch
            {
                var c when c.Contains("Password") => nameof(RegisterRequest.Password),
                var c when c.Contains("Email") => nameof(RegisterRequest.Email),
                var c when c.Contains("UserName") => nameof(RegisterRequest.Username),
                _ => string.Empty
            };
            ModelState.AddModelError(field, error.Description);
        }
        return ValidationProblem(ModelState);
    }
}
