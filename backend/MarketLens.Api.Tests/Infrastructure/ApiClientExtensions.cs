using System.Net.Http.Headers;
using System.Net.Http.Json;
using MarketLens.Api.Dtos;

namespace MarketLens.Api.Tests.Infrastructure;

internal static class ApiClientExtensions
{
    /// <summary>Registers a fresh user and returns a client authenticated as them.</summary>
    public static async Task<(HttpClient Client, AuthResponse Auth)> CreateUserClientAsync(
        this MarketLensFactory factory, string? username = null)
    {
        username ??= "user" + Guid.NewGuid().ToString("N")[..8];
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/account/register", new
        {
            username,
            email = $"{username}@example.com",
            password = "Passw0rd!"
        });
        response.EnsureSuccessStatusCode();

        var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.Token);
        return (client, auth);
    }
}
