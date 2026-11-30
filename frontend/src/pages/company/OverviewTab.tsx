import { FiExternalLink, FiFileText } from "react-icons/fi";
import { Link } from "react-router";
import { CommentsSection } from "../../components/company/CommentsSection";
import { ErrorState, LoadingBlock, Section, StateMessage, StatCard } from "../../components/ui";
import { useAsync } from "../../hooks/useAsync";
import {
  formatCompact,
  formatDate,
  formatMoneyCompact,
  formatPercent,
  formatPrice,
  formatRatio,
} from "../../lib/format";
import type { KeyMetrics } from "../../lib/types";
import { marketApi } from "../../services";
import { useCompany } from "./useCompany";

const metricRows: { label: string; hint: string; value: (m: KeyMetrics) => string }[] = [
  { label: "P/E ratio", hint: "Price relative to trailing twelve-month earnings", value: (m) => formatRatio(m.peRatio) },
  { label: "Price / book", hint: "Price relative to net asset value per share", value: (m) => formatRatio(m.priceToBook) },
  { label: "EV / EBITDA", hint: "Enterprise value relative to operating earnings", value: (m) => formatRatio(m.evToEbitda) },
  { label: "Enterprise value", hint: "Market cap plus debt, minus cash", value: (m) => formatMoneyCompact(m.enterpriseValue) },
  { label: "Gross margin", hint: "Revenue left after cost of goods sold", value: (m) => formatPercent(m.grossMargin) },
  { label: "Net margin", hint: "Revenue left as profit after all expenses", value: (m) => formatPercent(m.netMargin) },
  { label: "Return on equity", hint: "Net income relative to shareholders' equity", value: (m) => formatPercent(m.returnOnEquity) },
  { label: "Return on assets", hint: "How efficiently assets generate profit", value: (m) => formatPercent(m.returnOnAssets) },
  { label: "Current ratio", hint: "Ability to cover short-term obligations", value: (m) => formatRatio(m.currentRatio) },
  { label: "Debt / equity", hint: "Financial leverage", value: (m) => formatRatio(m.debtToEquity) },
  { label: "Free cash flow yield", hint: "Free cash flow relative to market cap", value: (m) => formatPercent(m.freeCashFlowYield) },
  { label: "Book value / share", hint: "Net assets per share", value: (m) => formatPrice(m.bookValuePerShare) },
];

export default function OverviewTab() {
  const profile = useCompany();
  const symbol = profile.symbol;

  const metrics = useAsync((signal) => marketApi.metrics(symbol, signal), [symbol]);
  const peers = useAsync((signal) => marketApi.peers(symbol, signal), [symbol]);
  const filings = useAsync((signal) => marketApi.filings(symbol, signal), [symbol]);

  const m = metrics.data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Market cap" value={formatMoneyCompact(profile.marketCap)} />
        <StatCard label="P/E ratio" value={formatRatio(m?.peRatio)} hint="Trailing twelve months" />
        <StatCard
          label="Dividend yield"
          value={formatPercent(m?.dividendYield)}
          hint={profile.lastDividend ? `${formatPrice(profile.lastDividend)} / share annually` : "No dividend"}
        />
        <StatCard label="52-week range" value={profile.range || "—"} hint={`Beta ${formatRatio(profile.beta)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Key metrics" subtitle="Trailing twelve months" className="lg:col-span-2">
          {metrics.loading ? (
            <LoadingBlock rows={6} />
          ) : metrics.error ? (
            <ErrorState error={metrics.error} onRetry={metrics.reload} />
          ) : !m ? (
            <StateMessage title="No metrics available" />
          ) : (
            <dl className="grid sm:grid-cols-2">
              {metricRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-3.5 sm:odd:border-r"
                >
                  <div className="min-w-0">
                    <dt className="text-sm font-medium text-slate-800">{row.label}</dt>
                    <p className="truncate text-xs text-slate-500">{row.hint}</p>
                  </div>
                  <dd className="num shrink-0 font-mono text-sm font-medium text-slate-900">{row.value(m)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Section>

        <Section title="About">
          <div className="space-y-4 p-5 text-sm">
            <p className="line-clamp-[10] leading-relaxed text-slate-600">{profile.description || "No description available."}</p>
            <dl className="grid grid-cols-2 gap-3">
              <Info label="CEO" value={profile.ceo} />
              <Info label="Employees" value={profile.fullTimeEmployees ? formatCompact(Number(profile.fullTimeEmployees)) : ""} />
              <Info label="Industry" value={profile.industry} />
              <Info label="Country" value={profile.country} />
              <Info label="IPO date" value={profile.ipoDate ? formatDate(profile.ipoDate) : ""} />
              {profile.website && (
                <div>
                  <dt className="text-slate-500">Website</dt>
                  <dd>
                    <a href={profile.website} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
                      {new URL(profile.website, "https://x").hostname.replace(/^www\./, "")} <FiExternalLink />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Similar companies" subtitle="Peers in the same sector and market cap range">
          {peers.loading ? (
            <LoadingBlock rows={3} />
          ) : peers.error ? (
            <ErrorState error={peers.error} onRetry={peers.reload} />
          ) : !peers.data?.length ? (
            <StateMessage title="No peers found" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {peers.data.map((p) => (
                <li key={p.symbol}>
                  <Link to={`/company/${encodeURIComponent(p.symbol)}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="font-mono text-sm font-semibold text-slate-900">{p.symbol}</span>
                      {p.companyName && <span className="ml-2 truncate text-sm text-slate-500">{p.companyName}</span>}
                    </span>
                    <span className="num shrink-0 text-sm text-slate-600">
                      {p.marketCap ? formatMoneyCompact(p.marketCap) : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Annual reports" subtitle="10-K filings from SEC EDGAR">
          {filings.loading ? (
            <LoadingBlock rows={3} />
          ) : filings.error ? (
            <ErrorState error={filings.error} onRetry={filings.reload} />
          ) : !filings.data?.length ? (
            <StateMessage title="No 10-K filings" message="This company may not file annual reports with the SEC." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {filings.data.map((f) => (
                <li key={f.link}>
                  <a href={f.link} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <FiFileText className="shrink-0 text-slate-400" />
                    <span className="flex-1 text-sm font-medium">
                      {f.formType} · fiscal {Number(f.filingDate.slice(0, 4)) - (Number(f.filingDate.slice(5, 7)) < 4 ? 1 : 0)}
                    </span>
                    <span className="text-sm text-slate-500">Filed {formatDate(f.filingDate)}</span>
                    <FiExternalLink className="text-slate-400" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <CommentsSection key={symbol} symbol={symbol} />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="truncate font-medium text-slate-800">{value || "—"}</dd>
    </div>
  );
}
