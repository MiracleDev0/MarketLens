using MarketLens.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace MarketLens.Api.Data;

public static class DatabaseInitializer
{
    /// <summary>
    /// Applies pending migrations (when <c>Database:MigrateOnStartup</c> is true) and
    /// creates the admin account described by <c>Seed:Admin*</c>, if configured.
    /// </summary>
    public static async Task InitializeDatabaseAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var services = scope.ServiceProvider;
        var config = services.GetRequiredService<IConfiguration>();
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DatabaseInitializer));

        var db = services.GetRequiredService<AppDbContext>();
        if (config.GetValue("Database:MigrateOnStartup", false) && db.Database.IsRelational())
        {
            await db.Database.MigrateAsync();
        }

        var email = config["Seed:AdminEmail"];
        var password = config["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var users = services.GetRequiredService<UserManager<AppUser>>();
        if (await users.FindByEmailAsync(email) is not null)
        {
            return;
        }

        var admin = new AppUser { UserName = config["Seed:AdminUsername"] ?? "admin", Email = email };
        var result = await users.CreateAsync(admin, password);
        if (result.Succeeded)
        {
            await users.AddToRolesAsync(admin, [AppRoles.Admin, AppRoles.User]);
            logger.LogInformation("Created admin account {Email}", email);
        }
        else
        {
            logger.LogWarning("Could not create admin account: {Errors}",
                string.Join("; ", result.Errors.Select(e => e.Description)));
        }
    }
}
