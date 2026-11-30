import { createContext, useContext } from "react";
import type { PortfolioItem } from "../lib/types";

export interface PortfolioContextValue {
  items: PortfolioItem[];
  loading: boolean;
  error: string | null;
  has: (symbol: string) => boolean;
  /** Symbols with an add/remove request in flight. */
  pending: Set<string>;
  add: (symbol: string) => Promise<boolean>;
  remove: (symbol: string) => Promise<boolean>;
  reload: () => void;
}

export const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error("usePortfolio must be used inside <PortfolioProvider>");
  return ctx;
}
