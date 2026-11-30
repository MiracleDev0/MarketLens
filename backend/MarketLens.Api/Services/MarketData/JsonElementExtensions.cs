using System.Globalization;
using System.Text.Json;

namespace MarketLens.Api.Services.MarketData;

/// <summary>
/// Forgiving readers for provider JSON. Each takes several candidate property
/// names because FMP renamed fields between its legacy (v3) and stable APIs
/// (e.g. <c>mktCap</c> became <c>marketCap</c>).
/// </summary>
internal static class JsonElementExtensions
{
    public static decimal? DecimalOrNull(this JsonElement e, params string[] names)
    {
        foreach (var name in names)
        {
            if (!e.TryGetProperty(name, out var p)) continue;
            switch (p.ValueKind)
            {
                case JsonValueKind.Number:
                    if (p.TryGetDecimal(out var d)) return d;
                    if (p.TryGetDouble(out var dbl) && double.IsFinite(dbl)
                        && Math.Abs(dbl) < (double)decimal.MaxValue) return (decimal)dbl;
                    break;
                case JsonValueKind.String when decimal.TryParse(p.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var s):
                    return s;
            }
        }
        return null;
    }

    public static decimal Decimal(this JsonElement e, params string[] names) => e.DecimalOrNull(names) ?? 0m;

    public static long? LongOrNull(this JsonElement e, params string[] names)
    {
        var value = e.DecimalOrNull(names);
        return value is null ? null : (long)Math.Clamp(value.Value, long.MinValue, long.MaxValue);
    }

    public static string String(this JsonElement e, params string[] names) => e.StringOrNull(names) ?? string.Empty;

    public static string? StringOrNull(this JsonElement e, params string[] names)
    {
        foreach (var name in names)
        {
            if (!e.TryGetProperty(name, out var p)) continue;
            switch (p.ValueKind)
            {
                case JsonValueKind.String when !string.IsNullOrWhiteSpace(p.GetString()):
                    return p.GetString()!.Trim();
                case JsonValueKind.Number:
                    return p.GetRawText();
            }
        }
        return null;
    }

    /// <summary>Enumerates the elements of an array, or nothing for any other kind.</summary>
    public static IEnumerable<JsonElement> Items(this JsonElement e) =>
        e.ValueKind == JsonValueKind.Array ? e.EnumerateArray() : [];

    public static JsonElement? FirstItem(this JsonElement e) =>
        e.ValueKind == JsonValueKind.Array && e.GetArrayLength() > 0 ? e[0] : null;
}
