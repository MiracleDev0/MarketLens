using System.Net;
using System.Net.Http.Json;
using MarketLens.Api.Dtos;
using MarketLens.Api.Tests.Infrastructure;

namespace MarketLens.Api.Tests;

public class PortfolioAndCommentTests(MarketLensFactory factory) : IClassFixture<MarketLensFactory>
{
    [Fact]
    public async Task Portfolio_add_list_and_remove()
    {
        var (client, _) = await factory.CreateUserClientAsync();

        var added = await client.PostAsJsonAsync("/api/portfolio", new { symbol = "aapl" });
        var duplicate = await client.PostAsJsonAsync("/api/portfolio", new { symbol = "AAPL" });
        var list = await client.GetFromJsonAsync<List<PortfolioItemDto>>("/api/portfolio");

        Assert.Equal(HttpStatusCode.Created, added.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        Assert.Equal("AAPL", Assert.Single(list!).Stock.Symbol);

        var removed = await client.DeleteAsync("/api/portfolio/aapl");
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Empty((await client.GetFromJsonAsync<List<PortfolioItemDto>>("/api/portfolio"))!);
    }

    [Fact]
    public async Task Portfolio_rejects_unknown_symbol()
    {
        var (client, _) = await factory.CreateUserClientAsync();

        var response = await client.PostAsJsonAsync("/api/portfolio", new { symbol = "NOPE" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Portfolios_are_private_to_each_user()
    {
        var (alice, _) = await factory.CreateUserClientAsync();
        var (bob, _) = await factory.CreateUserClientAsync();

        await alice.PostAsJsonAsync("/api/portfolio", new { symbol = "MSFT" });

        Assert.Empty((await bob.GetFromJsonAsync<List<PortfolioItemDto>>("/api/portfolio"))!);
    }

    [Fact]
    public async Task Anonymous_users_cannot_post_comments()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/comments/AAPL",
            new { title = "Hello", content = "World, again" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Only_the_author_can_edit_or_delete_a_comment()
    {
        var (author, auth) = await factory.CreateUserClientAsync();
        var (other, _) = await factory.CreateUserClientAsync();

        var created = await author.PostAsJsonAsync("/api/comments/msft", new { title = "Thesis", content = "Cloud keeps compounding." });
        var comment = (await created.Content.ReadFromJsonAsync<CommentDto>())!;

        var edit = new { title = "Edited", content = "Something different here." };
        Assert.Equal(HttpStatusCode.Forbidden, (await other.PutAsJsonAsync($"/api/comments/{comment.Id}", edit)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await other.DeleteAsync($"/api/comments/{comment.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await author.PutAsJsonAsync($"/api/comments/{comment.Id}", edit)).StatusCode);

        var list = await factory.CreateClient().GetFromJsonAsync<List<CommentDto>>("/api/comments/MSFT");
        var saved = Assert.Single(list!, c => c.Id == comment.Id);
        Assert.Equal("Edited", saved.Title);
        Assert.Equal(auth.User.Username, saved.CreatedBy);
        Assert.NotNull(saved.UpdatedAt);

        Assert.Equal(HttpStatusCode.NoContent, (await author.DeleteAsync($"/api/comments/{comment.Id}")).StatusCode);
    }

    [Fact]
    public async Task Stock_writes_are_admin_only()
    {
        var (client, _) = await factory.CreateUserClientAsync();

        var response = await client.PostAsJsonAsync("/api/stocks", new { symbol = "TEST", companyName = "Test Co" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
