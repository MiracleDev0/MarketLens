import { FiArrowRight } from "react-icons/fi";
import { Link } from "react-router";
import { SearchBox } from "../components/SearchBox";
import { useAuth } from "../context/auth";

const popular = [
  { symbol: "AAPL", name: "Apple" },
  { symbol: "MSFT", name: "Microsoft" },
  { symbol: "NVDA", name: "Nvidia" },
  { symbol: "AMZN", name: "Amazon" },
  { symbol: "GOOGL", name: "Alphabet" },
  { symbol: "TSLA", name: "Tesla" },
];

const features = [
  {
    title: "Five years of statements",
    text: "Income statement, balance sheet and cash flow, laid out year against year so trends are obvious at a glance.",
  },
  {
    title: "The ratios that matter",
    text: "Valuation, margins, returns and leverage on a trailing-twelve-month basis, next to the company's peers.",
  },
  {
    title: "Straight to the 10-K",
    text: "Every annual report links back to SEC EDGAR. When a number looks odd, read what management wrote about it.",
  },
  {
    title: "Your watchlist and notes",
    text: "Keep the companies you follow in one place, and write down your reasoning while it's still fresh.",
  },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="text-slate-900">
      {/* Hero */}
      <section className="border-b border-rule">
        <div className="mx-auto grid max-w-7xl gap-14 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:pt-24 lg:pb-28">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">Company research</p>
            <h1 className="mt-5 font-serif text-[2.75rem] leading-[1.05] font-medium tracking-tight text-slate-900 sm:text-6xl lg:text-[4.25rem]">
              Read the numbers
              <br />
              before the <em className="text-brand-700">narrative</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              Financial statements, key ratios and SEC filings for any listed company, on one page. No price
              predictions and no hot takes, just the figures you need to make up your own mind.
            </p>

            <div className="mt-9 max-w-xl">
              <SearchBox size="lg" withButton placeholder="Company or ticker, e.g. AAPL" />
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-1 gap-y-2 text-sm text-slate-500">
              <span className="mr-2">Popular:</span>
              {popular.map(({ symbol, name }, i) => (
                <span key={symbol} className="inline-flex items-baseline">
                  <Link
                    to={`/company/${symbol}`}
                    title={name}
                    className="font-mono text-[13px] font-medium text-slate-800 underline decoration-slate-300 underline-offset-4 hover:text-brand-700 hover:decoration-brand-400"
                  >
                    {symbol}
                  </Link>
                  {i < popular.length - 1 && <span className="ml-1 text-slate-300">·</span>}
                </span>
              ))}
            </div>
          </div>

          <StatementExcerpt />
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <h2 className="font-serif text-3xl leading-tight font-medium tracking-tight sm:text-4xl">
              A first look that doesn't take all afternoon.
            </h2>
            <p className="mt-4 max-w-sm text-slate-600">
              Search a ticker and you get a consistent view of the business, whichever company you pick.
            </p>
          </div>

          <ol className="grid gap-x-10 sm:grid-cols-2">
            {features.map(({ title, text }, i) => (
              <li key={title} className="border-t border-slate-900/80 pt-5 pb-10">
                <span className="font-mono text-xs text-slate-400">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Call to action */}
      {!isAuthenticated && (
        <section className="mx-auto max-w-7xl border-t border-rule px-4 pt-16 sm:px-6">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <h2 className="font-serif text-3xl leading-tight font-medium tracking-tight sm:text-4xl">
                Following a few companies?
              </h2>
              <p className="mt-3 text-slate-600">
                A free account keeps your watchlist on every device and lets you post research notes on any company.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-5">
              <Link
                to="/register"
                className="btn rounded-lg bg-slate-900 px-5 text-white hover:bg-slate-800"
              >
                Create a free account <FiArrowRight />
              </Link>
              <Link to="/login" className="text-sm font-medium text-slate-700 hover:text-slate-950">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero illustration: an excerpt of an income statement, as the app shows it. */

const years = ["2020", "2021", "2022", "2023", "2024"];
const rows: { label: string; values: number[]; strong?: boolean }[] = [
  { label: "Revenue", values: [8_412, 9_655, 9_120, 10_874, 12_306], strong: true },
  { label: "Gross profit", values: [3_281, 3_862, 3_557, 4_458, 5_168] },
  { label: "Operating income", values: [1_346, 1_738, 1_459, 2_066, 2_584] },
  { label: "Net income", values: [1_009, 1_313, 1_076, 1_577, 1_993], strong: true },
  { label: "Free cash flow", values: [884, 1_190, 1_201, 1_465, 1_871] },
];

const fmt = (n: number) => n.toLocaleString("en-US");

function StatementExcerpt() {
  const revenue = rows[0].values;
  const net = rows[3].values;
  const marginFirst = (net[0] / revenue[0]) * 100;
  const marginLast = (net[4] / revenue[4]) * 100;

  return (
    <figure aria-label="Example of an income statement in MarketLens" className="relative w-full min-w-0">
      <div className="rounded-lg border border-rule bg-white shadow-[0_1px_0_rgba(15,23,42,0.04),0_20px_40px_-24px_rgba(15,23,42,0.25)]">
        <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Example Industries Inc.</p>
            <p className="mt-0.5 text-xs text-slate-500">Income statement · fiscal years · USD millions</p>
          </div>
          <span className="rounded border border-dashed border-slate-300 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-slate-500 uppercase">
            Sample data
          </span>
        </div>

        <div className="overflow-x-auto">
        <table className="num w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500">
              <th scope="col" className="px-5 py-2.5 text-left font-medium">
                <span className="sr-only">Line item</span>
              </th>
              {years.map((y, i) => (
                <th
                  key={y}
                  scope="col"
                  className={`px-2.5 py-2.5 text-right font-medium ${i < 2 ? "hidden sm:table-cell" : ""} ${i === 4 ? "text-slate-900" : ""}`}
                >
                  {y}
                </th>
              ))}
              <th scope="col" className="hidden py-2.5 pr-5 pl-2 text-right font-medium md:table-cell">
                Trend
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, values, strong }) => (
              <tr key={label} className="border-t border-slate-100">
                <th
                  scope="row"
                  className={`px-5 py-2.5 text-left whitespace-nowrap ${strong ? "font-semibold text-slate-900" : "font-normal text-slate-600"}`}
                >
                  {label}
                </th>
                {values.map((v, i) => (
                  <td
                    key={i}
                    className={`px-2.5 py-2.5 text-right font-mono text-[13px] ${i < 2 ? "hidden sm:table-cell" : ""} ${
                      i === 4 ? "bg-slate-50 font-medium text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {fmt(v)}
                  </td>
                ))}
                <td className="hidden py-2.5 pr-5 pl-2 md:table-cell">
                  <Sparkline values={values} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-rule px-5 py-3 text-xs text-slate-500">
          <span>
            Net margin{" "}
            <span className="font-mono text-slate-700">{marginFirst.toFixed(1)}%</span> →{" "}
            <span className="font-mono font-medium text-emerald-700">{marginLast.toFixed(1)}%</span>
          </span>
          <span className="hidden sm:inline">Source: annual 10-K filings</span>
        </div>
      </div>

      {/* A margin note, the way you'd annotate a printout. */}
      <figcaption className="mt-4 flex items-start gap-2 pl-1 font-serif text-[15px] text-slate-600 italic lg:absolute lg:-bottom-12 lg:left-6 lg:mt-0">
        <span aria-hidden="true" className="not-italic text-brand-600">↳</span>
        2022 dip in revenue, but cash flow held up. Worth a look in the 10-K.
      </figcaption>
    </figure>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const w = 52;
  const h = 18;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - min) / (max - min || 1)) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const last = points.split(" ").at(-1)!.split(",");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-auto h-[18px] w-[52px]" aria-hidden="true">
      <polyline points={points} fill="none" stroke="#94a3b8" strokeWidth="1.25" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2" fill="#0f172a" />
    </svg>
  );
}
