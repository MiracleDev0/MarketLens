using MarketLens.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace MarketLens.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<Stock> Stocks => Set<Stock>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<PortfolioItem> PortfolioItems => Set<PortfolioItem>();

    /// <summary>
    /// All timestamps are stored in UTC. SQL Server's datetime2 doesn't keep the
    /// "kind", so mark values read back as UTC; otherwise they serialize without
    /// a trailing "Z" and browsers treat them as local time.
    /// </summary>
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }

    private sealed class UtcDateTimeConverter() : Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
        v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Stock>(stock =>
        {
            stock.HasIndex(s => s.Symbol).IsUnique();
            stock.Property(s => s.Symbol).HasMaxLength(16);
            stock.Property(s => s.CompanyName).HasMaxLength(200);
            stock.Property(s => s.Industry).HasMaxLength(100);
            stock.Property(s => s.Sector).HasMaxLength(100);
            stock.Property(s => s.LogoUrl).HasMaxLength(500);
            stock.Property(s => s.Price).HasPrecision(18, 2);
            stock.Property(s => s.LastDividend).HasPrecision(18, 4);
        });

        builder.Entity<Comment>(comment =>
        {
            comment.Property(c => c.Title).HasMaxLength(120);
            comment.Property(c => c.Content).HasMaxLength(2000);
            comment.HasOne(c => c.Stock).WithMany(s => s.Comments).HasForeignKey(c => c.StockId);
            comment.HasOne(c => c.AppUser).WithMany(u => u.Comments).HasForeignKey(c => c.AppUserId);
        });

        builder.Entity<PortfolioItem>(item =>
        {
            item.HasKey(p => new { p.AppUserId, p.StockId });
            item.HasOne(p => p.AppUser).WithMany(u => u.PortfolioItems).HasForeignKey(p => p.AppUserId);
            item.HasOne(p => p.Stock).WithMany(s => s.PortfolioItems).HasForeignKey(p => p.StockId);
        });

        // Fixed ids/stamps keep the seed data stable between migrations.
        builder.Entity<IdentityRole>().HasData(
            new IdentityRole
            {
                Id = AppRoles.AdminId,
                Name = AppRoles.Admin,
                NormalizedName = AppRoles.Admin.ToUpperInvariant(),
                ConcurrencyStamp = "a1d4f3b2-0b6c-4c8e-9a51-0f6f1c2d3e01"
            },
            new IdentityRole
            {
                Id = AppRoles.UserId,
                Name = AppRoles.User,
                NormalizedName = AppRoles.User.ToUpperInvariant(),
                ConcurrencyStamp = "b2e5a4c3-1c7d-4d9f-8b62-1a7a2d3e4f02"
            });
    }
}
