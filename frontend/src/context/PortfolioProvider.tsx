import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { getErrorMessage } from "../lib/api";
import type { PortfolioItem } from "../lib/types";
import { portfolioApi } from "../services";
import { useAuth } from "./auth";
import { PortfolioContext, type PortfolioContextValue } from "./portfolio";

interface Loaded {
  key: string;
  items: PortfolioItem[];
  error: string | null;
}

/** Loads the signed-in user's portfolio once and shares it across the app. */
export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());

  // One key per user + reload; data loaded for another key is ignored.
  const key = user ? `${user.id}:${version}` : null;

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    portfolioApi
      .list()
      .then((items) => {
        if (!cancelled) setLoaded({ key, items, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoaded({ key, items: [], error: getErrorMessage(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const sameUser = !!user && loaded?.key.startsWith(`${user.id}:`);
  const items = useMemo(() => (sameUser ? loaded!.items : []), [sameUser, loaded]);
  const loading = !!key && loaded?.key !== key;

  const setItems = (update: (prev: PortfolioItem[]) => PortfolioItem[]) =>
    setLoaded((prev) => (prev ? { ...prev, items: update(prev.items) } : prev));

  const track = (symbol: string, on: boolean) =>
    setPending((prev) => {
      const next = new Set(prev);
      if (on) next.add(symbol);
      else next.delete(symbol);
      return next;
    });

  const add = useCallback(async (raw: string) => {
    const symbol = raw.toUpperCase();
    track(symbol, true);
    try {
      const item = await portfolioApi.add(symbol);
      setItems((prev) => [item, ...prev.filter((i) => i.stock.symbol !== symbol)]);
      toast.success(`${symbol} added to your portfolio`);
      return true;
    } catch (e) {
      toast.error(getErrorMessage(e, `Couldn't add ${symbol}.`));
      return false;
    } finally {
      track(symbol, false);
    }
  }, []);

  const remove = useCallback(async (raw: string) => {
    const symbol = raw.toUpperCase();
    track(symbol, true);
    try {
      await portfolioApi.remove(symbol);
      setItems((prev) => prev.filter((i) => i.stock.symbol !== symbol));
      toast.success(`${symbol} removed`);
      return true;
    } catch (e) {
      toast.error(getErrorMessage(e, `Couldn't remove ${symbol}.`));
      return false;
    } finally {
      track(symbol, false);
    }
  }, []);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      items,
      loading,
      error: sameUser ? (loaded?.error ?? null) : null,
      pending,
      has: (symbol) => items.some((i) => i.stock.symbol === symbol.toUpperCase()),
      add,
      remove,
      reload: () => setVersion((v) => v + 1),
    }),
    [items, loading, sameUser, loaded, pending, add, remove],
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}
