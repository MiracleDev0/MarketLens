namespace MarketLens.Api.Services.MarketData;

public enum MarketDataError
{
    /// <summary>No API key is configured, or the provider rejected it.</summary>
    NotConfigured,
    /// <summary>The endpoint or symbol is not available on the current provider plan.</summary>
    NotAvailable,
    /// <summary>The provider's rate limit was hit.</summary>
    RateLimited,
    /// <summary>The provider failed or could not be reached.</summary>
    Upstream
}

public class MarketDataException(MarketDataError error, string message, Exception? inner = null)
    : Exception(message, inner)
{
    public MarketDataError Error { get; } = error;
}
