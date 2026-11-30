import { FiCheck, FiPlus } from "react-icons/fi";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/auth";
import { usePortfolio } from "../context/portfolio";
import { Spinner } from "./ui";

/** Adds/removes a symbol from the portfolio, sending signed-out users to sign in first. */
export function WatchButton({ symbol, compact = false }: { symbol: string; compact?: boolean }) {
  const { isAuthenticated } = useAuth();
  const { has, add, remove, pending } = usePortfolio();
  const navigate = useNavigate();
  const location = useLocation();

  const saved = has(symbol);
  const busy = pending.has(symbol.toUpperCase());

  const onClick = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location.pathname + location.search } });
      return;
    }
    void (saved ? remove(symbol) : add(symbol));
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={saved}
      className={
        compact
          ? `btn-secondary px-3 py-1.5 text-[13px] ${saved ? "border-slate-900 text-slate-900" : ""}`
          : saved
            ? "btn-secondary"
            : "btn-primary"
      }
      title={saved ? "Remove from portfolio" : "Add to portfolio"}
    >
      {busy ? <Spinner className="h-4 w-4" /> : saved ? <FiCheck /> : <FiPlus />}
      {saved ? "In portfolio" : "Add to portfolio"}
    </button>
  );
}
