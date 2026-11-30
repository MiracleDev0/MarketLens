import { useEffect, useState, type FormEvent } from "react";
import { FiChevronRight, FiSearch } from "react-icons/fi";
import { Link, useSearchParams } from "react-router";
import { CompanyLogo, ErrorState, LoadingBlock, Spinner, StateMessage } from "../components/ui";
import { WatchButton } from "../components/WatchButton";
import { useAsync } from "../hooks/useAsync";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { marketApi } from "../services";

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const [input, setInput] = useState(q);

  // Results update as you type: once typing pauses, mirror the text into the URL
  // (replace, not push, so Back doesn't step through every keystroke).
  const debounced = useDebouncedValue(input.trim(), 300);

  // If the URL changes from outside (Back button, a link), show that query in the box.
  // URL changes we made ourselves always equal `debounced`, so they never clobber typing.
  const [lastQ, setLastQ] = useState(q);
  if (lastQ !== q) {
    setLastQ(q);
    if (q !== debounced) setInput(q);
  }
  useEffect(() => {
    if (debounced !== q) setParams(debounced ? { q: debounced } : {}, { replace: true });
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data, error, loading, reload } = useAsync(
    (signal) => (q ? marketApi.search(q, signal) : Promise.resolve([])),
    [q],
    { keepPrevious: true },
  );

  const submit = (e: FormEvent) => {
    e.preventDefault(); // results are already live; Enter just applies the text immediately
    const next = input.trim();
    if (next !== q) setParams(next ? { q: next } : {}, { replace: true });
  };

  const pending = input.trim() !== q || (loading && !!q);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="page-title">Explore companies</h1>
      <p className="mt-2 text-slate-500">Search by ticker symbol or company name. Results update as you type.</p>

      <form onSubmit={submit} className="mt-6" role="search">
        <label className="relative block">
          <span className="sr-only">Search</span>
          <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
          <input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. Microsoft, TSLA, Nvidia"
            className="input py-3 pr-10 pl-10"
            autoComplete="off"
            spellCheck={false}
            maxLength={50}
          />
          {pending && input.trim() && (
            <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400">
              <Spinner className="h-4 w-4" />
            </span>
          )}
        </label>
      </form>

      <div className="card mt-8 overflow-hidden">
        {!q && !input.trim() ? (
          <StateMessage title="Start typing to search" message="Try a company name like “Coca-Cola” or a ticker like “KO”." />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} title="Search failed" />
        ) : !data ? (
          <LoadingBlock rows={5} />
        ) : !data.length && !pending ? (
          <StateMessage title={`No results for “${q}”`} message="Check the spelling or try the ticker symbol." />
        ) : (
          <ul className={`divide-y divide-slate-100 transition-opacity ${pending ? "opacity-60" : ""}`}>
            {data.map((r) => (
              <li key={r.symbol} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
                <CompanyLogo symbol={r.symbol} />
                <Link to={`/company/${encodeURIComponent(r.symbol)}`} className="group min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900 decoration-slate-300 underline-offset-4 group-hover:underline">{r.name}</p>
                  <p className="truncate text-sm text-slate-500">
                    <span className="font-mono font-medium text-slate-700">{r.symbol}</span>
                    {r.exchange && ` · ${r.exchangeFullName || r.exchange}`}
                    {r.currency && ` · ${r.currency}`}
                  </p>
                </Link>
                <div className="hidden sm:block">
                  <WatchButton symbol={r.symbol} compact />
                </div>
                <Link
                  to={`/company/${encodeURIComponent(r.symbol)}`}
                  aria-label={`Open ${r.name}`}
                  className="text-slate-400 hover:text-slate-900"
                >
                  <FiChevronRight className="h-5 w-5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
