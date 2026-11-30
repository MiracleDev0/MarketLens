using MarketLens.Api.Services.MarketData;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace MarketLens.Api.Infrastructure;

/// <summary>
/// Turns <see cref="MarketDataException"/>s into ProblemDetails responses, so
/// controllers don't need try/catch around every provider call. The
/// <c>code</c> extension lets the frontend show a specific message.
/// </summary>
public sealed class MarketDataExceptionHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is not MarketDataException ex)
        {
            return false;
        }

        var (status, title, code) = ex.Error switch
        {
            MarketDataError.NotConfigured => (StatusCodes.Status503ServiceUnavailable, "Market data unavailable", "market_data_not_configured"),
            MarketDataError.NotAvailable => (StatusCodes.Status403Forbidden, "Not on current plan", "market_data_not_available"),
            MarketDataError.RateLimited => (StatusCodes.Status429TooManyRequests, "Market data limit reached", "market_data_rate_limited"),
            _ => (StatusCodes.Status502BadGateway, "Market data provider error", "market_data_upstream")
        };

        context.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = ex.Message,
                Extensions = { ["code"] = code }
            }
        });
    }
}
