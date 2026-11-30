import { FiArrowDownRight, FiArrowUpRight } from "react-icons/fi";
import { Suspense } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router";
import { CompanyLogo, ErrorState, LoadingBlock, Skeleton, StateMessage } from "../../components/ui";
import { WatchButton } from "../../components/WatchButton";
import { useAsync } from "../../hooks/useAsync";
import { getErrorStatus } from "../../lib/api";
import { formatPrice, formatSignedPercent } from "../../lib/format";
import { marketApi } from "../../services";

const tabs = [
  { to: "", label: "Overview", end: true },
  { to: "income-statement", label: "Income statement" },
  { to: "balance-sheet", label: "Balance sheet" },
  { to: "cash-flow", label: "Cash flow" },
  { to: "dividends", label: "Dividends" },
];


export default function CompanyPage() {
  const symbol = (useParams().symbol ?? "").toUpperCase();
  const { data: profile, error, loading, reload } = useAsync((signal) => marketApi.profile(symbol, signal), [symbol]);

  if (loading) return <HeaderSkeleton />;

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="card">
          {getErrorStatus(error) === 404 ? (
            <StateMessage
              title={`We couldn't find “${symbol}”`}
              message="It may be delisted, or the ticker might be spelled differently."
              action={
                <Link to={`/search?q=${encodeURIComponent(symbol)}`} className="btn-primary">
                  Search for it instead
                </Link>
              }
            />
          ) : (
            <ErrorState error={error} onRetry={reload} title={`Couldn't load ${symbol}`} />
          )}
        </div>
      </div>
    );
  }

  const up = profile.change >= 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <CompanyLogo src={profile.logoUrl} symbol={profile.symbol} size="h-14 w-14" />
          <div className="min-w-0">
            <h1 className="truncate font-serif text-3xl font-medium tracking-tight sm:text-4xl">{profile.companyName}</h1>
            <p className="text-sm text-slate-500">
              <span className="font-mono font-semibold text-slate-700">{profile.symbol}</span>
              {profile.exchange && ` · ${profile.exchange}`}
              {profile.sector && ` · ${profile.sector}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <p className="num font-mono text-2xl font-medium">{formatPrice(profile.price, profile.currency)}</p>
            <p className={`num inline-flex items-center gap-1 text-sm font-medium ${up ? "text-gain" : "text-loss"}`}>
              {up ? <FiArrowUpRight /> : <FiArrowDownRight />}
              {formatPrice(Math.abs(profile.change), profile.currency)} ({formatSignedPercent(profile.changePercentage)})
            </p>
          </div>
          <WatchButton symbol={profile.symbol} />
        </div>
      </header>

      <nav className="mt-8 -mb-px flex gap-1 overflow-x-auto border-b border-rule" aria-label="Company sections">
        {tabs.map((tab) => (
          <NavLink
            key={tab.label}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition ${
                isActive
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6">
        <Suspense fallback={<div className="card"><LoadingBlock rows={6} /></div>}>
          <Outlet context={profile} />
        </Suspense>
      </div>
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true">
      <div className="flex items-center gap-4">
        <Skeleton className="h-14 w-14" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <Skeleton className="mt-10 h-10 w-full" />
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    </div>
  );
}
