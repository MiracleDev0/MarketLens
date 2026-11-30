using System.Net;
using System.Net.Http.Json;
using MarketLens.Api.Dtos;
using MarketLens.Api.Tests.Infrastructure;

namespace MarketLens.Api.Tests;

public class AccountTests(MarketLensFactory factory) : IClassFixture<MarketLensFactory>
{
    [Fact]
    public async Task Register_returns_token_and_user_role()
    {
        var (_, auth) = await factory.CreateUserClientAsync("Carol");

        Assert.False(string.IsNullOrWhiteSpace(auth.Token));
        Assert.Equal("Carol", auth.User.Username);
        Assert.Contains("User", auth.User.Roles);
    }

    [Fact]
    public async Task Register_rejects_weak_password_with_field_error()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/account/register",
            new { username = "weakling", email = "weak@example.com", password = "alllowercase" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblem>();
        Assert.True(problem!.Errors.ContainsKey("Password"));
    }

    [Fact]
    public async Task Login_is_case_insensitive_and_accepts_email()
    {
        await factory.CreateUserClientAsync("DaveCase");
        var client = factory.CreateClient();

        var byName = await client.PostAsJsonAsync("/api/account/login", new { login = "davecase", password = "Passw0rd!" });
        var byEmail = await client.PostAsJsonAsync("/api/account/login", new { login = "DaveCase@example.com", password = "Passw0rd!" });

        Assert.Equal(HttpStatusCode.OK, byName.StatusCode);
        Assert.Equal(HttpStatusCode.OK, byEmail.StatusCode);
    }

    [Fact]
    public async Task Login_with_wrong_password_is_unauthorized()
    {
        await factory.CreateUserClientAsync("erin");

        var response = await factory.CreateClient().PostAsJsonAsync("/api/account/login", new { login = "erin", password = "WrongPass1" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_requires_a_token()
    {
        var anonymous = await factory.CreateClient().GetAsync("/api/account/me");
        var (client, auth) = await factory.CreateUserClientAsync();
        var me = await client.GetFromJsonAsync<UserDto>("/api/account/me");

        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(auth.User.Id, me!.Id);
    }

    private sealed record ValidationProblem(Dictionary<string, string[]> Errors);
}
