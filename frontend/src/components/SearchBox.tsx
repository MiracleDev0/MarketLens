import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FiArrowRight, FiSearch } from "react-icons/fi";
import { useNavigate } from "react-router";
import { useAsync } from "../hooks/useAsync";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { getErrorMessage } from "../lib/api";
import { marketApi } from "../services";
import { Spinner } from "./ui";

const MAX_SUGGESTIONS = 7;

interface SearchBoxProps {
  placeholder?: string;
  /** "light" for white backgrounds, "muted" for the nav bar, "dark" for dark backgrounds. */
  tone?: "light" | "muted" | "dark";
  size?: "md" | "lg";
  /** Show a submit button next to the input. */
  withButton?: boolean;
  autoFocus?: boolean;
  /** Focus the input when "/" is pressed anywhere on the page, and show that hint. */
  shortcut?: boolean;
}

/**
 * Search input with live suggestions (an ARIA combobox). Typing shows matching
 * companies after a short pause; picking one opens its page, and Enter with
 * nothing highlighted opens the full results page.
 */
export function SearchBox({
  placeholder = "Search ticker or company…",
  tone = "light",
  size = "md",
  withButton = false,
  autoFocus = false,
  shortcut = false,
}: SearchBoxProps) {
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  const query = useDebouncedValue(value.trim(), 250);
  const { data, error, loading } = useAsync(
    (signal) => (query ? marketApi.search(query, signal) : Promise.resolve([])),
    [query],
    { keepPrevious: true },
  );

  const suggestions = (data ?? []).slice(0, MAX_SUGGESTIONS);
  const typing = value.trim() !== query; // waiting for the debounce
  const busy = !!value.trim() && (typing || loading);
  const showList = open && !!value.trim();

  // Reset the highlighted row whenever the result set changes.
  const [lastQuery, setLastQuery] = useState(query);
  if (lastQuery !== query) {
    setLastQuery(query);
    setActive(-1);
  }

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const reset = () => {
    setValue("");
    close();
    inputRef.current?.blur();
  };

  const openCompany = (symbol: string) => {
    reset();
    navigate(`/company/${encodeURIComponent(symbol)}`);
  };

  const openResults = () => {
    const q = value.trim();
    if (!q) return;
    reset();
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (active >= 0 && suggestions[active]) openCompany(suggestions[active].symbol);
    else openResults();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      close();
    }
  };

  const dark = tone === "dark";
  const inputClass =
    tone === "dark"
      ? "w-full rounded-xl border border-white/15 bg-white/10 pr-10 pl-11 text-white placeholder:text-slate-400 focus:border-brand-400 focus:bg-white/15 focus:outline-none"
      : tone === "muted"
        ? "w-full rounded-lg border border-transparent bg-slate-100 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-500 transition hover:bg-slate-200/70 focus:border-slate-300 focus:bg-white focus:ring-4 focus:ring-slate-100 focus:outline-none"
        : "input pr-10 pl-10";
  const iconLeft = dark ? "left-4" : tone === "muted" ? "left-3" : "left-3.5";
  const sizeClass = size === "lg" ? "py-3.5" : "py-2";

  return (
    <form onSubmit={submit} role="search" className="relative flex w-full gap-2">
      <div className="relative flex-1">
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search companies
        </label>
        <FiSearch
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 ${iconLeft}`}
        />
        <input
          ref={inputRef}
          id={`${listId}-input`}
          value={value}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          maxLength={50}
          placeholder={placeholder}
          className={`${inputClass} ${sizeClass}`}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        />
        {shortcut && !busy && !value && (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-slate-300 bg-white px-1.5 font-mono text-[11px] leading-5 text-slate-500"
          >
            /
          </kbd>
        )}
        {busy && (
          <span className={`absolute top-1/2 right-3.5 -translate-y-1/2 ${dark ? "text-slate-300" : "text-slate-400"}`}>
            <Spinner className="h-4 w-4" />
          </span>
        )}

        {showList && (
          <div
            className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-rule bg-white text-left text-slate-900 shadow-xl"
            // Keep focus in the input so clicks register before onBlur closes the list.
            onMouseDown={(e) => e.preventDefault()}
          >
            <ul id={listId} role="listbox" aria-label="Suggestions" className="max-h-96 overflow-y-auto py-1">
              {suggestions.map((s, i) => (
                <li
                  key={s.symbol}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => openCompany(s.symbol)}
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${i === active ? "bg-slate-100" : ""}`}
                >
                  <span className="w-20 shrink-0 truncate font-mono text-sm font-semibold text-slate-900">{s.symbol}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{s.name}</span>
                  <span className="shrink-0 text-xs text-slate-400">{s.exchange}</span>
                </li>
              ))}
            </ul>

            {!busy && error ? (
              <p className="px-4 py-3 text-sm text-amber-700">{getErrorMessage(error)}</p>
            ) : !busy && query && suggestions.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">No companies match “{query}”.</p>
            ) : busy && suggestions.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">Searching…</p>
            ) : null}

            <button
              type="button"
              onClick={openResults}
              className="flex w-full items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              See all results for “{value.trim()}” <FiArrowRight />
            </button>
          </div>
        )}
      </div>

      {withButton && (
        <button
          type="submit"
          className="btn rounded-lg bg-slate-900 px-6 text-white hover:bg-slate-800 disabled:opacity-100"
          disabled={!value.trim()}
        >
          Search
        </button>
      )}
    </form>
  );
}
