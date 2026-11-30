import { FiPlus, FiTrash2 } from "react-icons/fi";
import { Link } from "react-router";
import { CompanyLogo, LoadingBlock, Spinner, StateMessage, StatCard } from "../components/ui";
import { usePortfolio } from "../context/portfolio";
import { formatDate, formatMoneyCompact, formatPrice } from "../lib/format";

export default function PortfolioPage() {
  const { items, loading, error, remove, pending, reload } = usePortfolio();

  const totalCap = items.reduce((sum, i) => sum + i.stock.marketCap, 0);
  const sectors = new Set(items.map((i) => i.stock.sector).filter(Boolean));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Your portfolio</h1>
          <p className="mt-2 text-slate-500">Companies you're keeping an eye on.</p>
        </div>
        <Link to="/search" className="btn-primary">
          <FiPlus /> Add companies
        </Link>
      </div>

      {items.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Companies" value={items.length} />
          <StatCard label="Sectors" value={sectors.size} hint={[...sectors].slice(0, 3).join(", ")} />
          <StatCard label="Combined market cap" value={formatMoneyCompact(totalCap)} />
        </div>
      )}

      <div className="mt-8">
        {loading && !items.length ? (
          <div className="card">
            <LoadingBlock rows={4} />
          </div>
        ) : error ? (
          <div className="card">
            <StateMessage
              tone="error"
              title="Couldn't load your portfolio"
              message={error}
              action={<button className="btn-secondary" onClick={reload}>Try again</button>}
            />
          </div>
        ) : !items.length ? (
          <div className="card">
            <StateMessage
              title="Your portfolio is empty"
              message="Search for a company and choose “Add to portfolio” to start tracking it."
              action={<Link to="/search" className="btn-primary">Find a company</Link>}
            />
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ stock, addedAt }) => (
              <li key={stock.symbol} className="card flex flex-col p-5 transition hover:border-slate-300">
                <div className="flex items-start gap-3">
                  <CompanyLogo src={stock.logoUrl} symbol={stock.symbol} size="h-12 w-12" />
                  <Link to={`/company/${stock.symbol}`} className="group min-w-0 flex-1">
                    <p className="truncate font-semibold decoration-slate-300 underline-offset-4 group-hover:underline">{stock.companyName}</p>
                    <p className="font-mono text-sm text-slate-500">{stock.symbol}</p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(stock.symbol)}
                    disabled={pending.has(stock.symbol)}
                    className="btn-ghost -mt-1 -mr-2 px-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove ${stock.symbol}`}
                  >
                    {pending.has(stock.symbol) ? <Spinner className="h-4 w-4" /> : <FiTrash2 />}
                  </button>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-slate-500">Price</dt>
                    <dd className="num font-mono font-medium">{formatPrice(stock.price)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Market cap</dt>
                    <dd className="num font-mono font-medium">{formatMoneyCompact(stock.marketCap)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Industry</dt>
                    <dd className="truncate font-medium">{stock.industry || "—"}</dd>
                  </div>
                </dl>

                <p className="mt-auto pt-4 text-xs text-slate-400">Added {formatDate(addedAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
