import { useState, type ReactNode } from "react";
import { FiAlertTriangle, FiInbox, FiRefreshCw } from "react-icons/fi";
import { getErrorMessage } from "../lib/api";

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-6" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-5" />
      ))}
    </div>
  );
}

interface StateMessageProps {
  title: string;
  message?: ReactNode;
  tone?: "empty" | "error";
  action?: ReactNode;
}

export function StateMessage({ title, message, tone = "empty", action }: StateMessageProps) {
  const Icon = tone === "error" ? FiAlertTriangle : FiInbox;
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span
        className={`mb-3 grid h-11 w-11 place-items-center rounded-full ${
          tone === "error" ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate-500"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className="font-semibold text-slate-900">{title}</p>
      {message && <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "Couldn't load this data" }: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <StateMessage
      tone="error"
      title={title}
      message={getErrorMessage(error)}
      action={
        onRetry && (
          <button type="button" className="btn-secondary" onClick={onRetry}>
            <FiRefreshCw /> Try again
          </button>
        )
      }
    />
  );
}

export function Section({ title, subtitle, action, children, className = "" }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-serif text-lg leading-snug font-medium text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function StatCard({ label, value, hint, tone }: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "gain" | "loss";
}) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      <p
        className={`num mt-1.5 truncate text-xl font-semibold ${
          tone === "gain" ? "text-gain" : tone === "loss" ? "text-loss" : "text-slate-900"
        }`}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** A company logo with a lettered fallback when the image is missing or fails to load. */
export function CompanyLogo({ src, symbol, size = "h-10 w-10" }: { src?: string | null; symbol: string; size?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={`${size} grid shrink-0 place-items-center rounded-lg border border-rule bg-slate-50 font-mono text-[11px] font-semibold text-slate-600`}>
        {symbol.slice(0, 4)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${size} shrink-0 rounded-lg border border-rule bg-white object-contain p-1`}
    />
  );
}
