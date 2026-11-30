type Num = number | null | undefined;

const isNum = (n: Num): n is number => typeof n === "number" && Number.isFinite(n);

const compact = (n: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);

/** $1.23T, -$450.1M ... */
export function formatMoneyCompact(n: Num): string {
  if (!isNum(n)) return "—";
  return (n < 0 ? "-$" : "$") + compact(Math.abs(n));
}

/** 1.23T, 450.1M ... */
export function formatCompact(n: Num): string {
  return isNum(n) ? compact(n) : "—";
}

export function formatPrice(n: Num, currency = "USD"): string {
  if (!isNum(n)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(n);
}

/** 0.2345 → 23.45% */
export function formatPercent(ratio: Num, digits = 2): string {
  return isNum(ratio) ? `${(ratio * 100).toFixed(digits)}%` : "—";
}

/** Values that are already percentages: 1.23 → +1.23% */
export function formatSignedPercent(value: Num): string {
  if (!isNum(value)) return "—";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function formatRatio(n: Num, digits = 2): string {
  return isNum(n) ? n.toFixed(digits) : "—";
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function timeAgo(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(-Math.round(seconds / size), unit);
  }
  return "just now";
}
