using Microsoft.AspNetCore.Identity;

namespace MarketLens.Api.Models;

public class AppUser : IdentityUser
{
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<PortfolioItem> PortfolioItems { get; set; } = [];
    public List<Comment> Comments { get; set; } = [];
}
