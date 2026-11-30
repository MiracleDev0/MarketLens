using MarketLens.Api;
using MarketLens.Api.Data;
using MarketLens.Api.Infrastructure;
using MarketLens.Api.Repositories;
using MarketLens.Api.Services;
using MarketLens.Api.Services.Auth;
using MarketLens.Api.Services.MarketData;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// --- Data -----------------------------------------------------------------
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(config.GetConnectionString("DefaultConnection")));

// --- Auth -----------------------------------------------------------------
builder.Services.AddIdentityAndJwt(config);
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<ITokenService, TokenService>();

// --- Market data (FMP for financials, SEC EDGAR for filings) --------------
builder.Services.AddMemoryCache();
builder.Services.Configure<FmpOptions>(config.GetSection(FmpOptions.SectionName));
builder.Services.Configure<SecOptions>(config.GetSection(SecOptions.SectionName));

builder.Services.AddHttpClient<IMarketDataService, FmpMarketDataService>((sp, http) =>
{
    http.BaseAddress = new Uri(sp.GetRequiredService<IOptions<FmpOptions>>().Value.BaseUrl);
    http.Timeout = TimeSpan.FromSeconds(15);
});
builder.Services.AddHttpClient<IFilingsService, SecFilingsService>((sp, http) =>
{
    var sec = sp.GetRequiredService<IOptions<SecOptions>>().Value;
    http.BaseAddress = new Uri(sec.BaseUrl);
    // SEC's recommended "AppName contact@email" format isn't a strict RFC product token.
    http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", sec.UserAgent);
    http.Timeout = TimeSpan.FromSeconds(15);
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
{
    AutomaticDecompression = System.Net.DecompressionMethods.All
});

// --- Application services -------------------------------------------------
builder.Services.AddScoped<IStockRepository, StockRepository>();
builder.Services.AddScoped<ICommentRepository, CommentRepository>();
builder.Services.AddScoped<IPortfolioRepository, PortfolioRepository>();
builder.Services.AddScoped<IStockCatalog, StockCatalog>();

// --- Web ------------------------------------------------------------------
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<MarketDataExceptionHandler>();
builder.Services.AddFrontendCors(config);
builder.Services.AddProxyForwardedHeaders();
builder.Services.AddMarketLensRateLimiting();
builder.Services.AddSwaggerWithJwt();
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();

var app = builder.Build();

// First, so everything after it sees the real client IP and scheme.
app.UseProxyForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment() || config.GetValue("Swagger:Enabled", false))
{
    app.UseSwagger();
    app.UseSwaggerUI(options => options.DocumentTitle = "MarketLens API");
}

app.UseCors(ServiceCollectionExtensions.CorsPolicy);
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");
app.MapGet("/", () => Results.Redirect(app.Environment.IsDevelopment() ? "/swagger" : "/health"))
    .ExcludeFromDescription();

await app.InitializeDatabaseAsync();
await app.RunAsync();

/// <summary>Exposed so integration tests can use <c>WebApplicationFactory&lt;Program&gt;</c>.</summary>
public partial class Program;
