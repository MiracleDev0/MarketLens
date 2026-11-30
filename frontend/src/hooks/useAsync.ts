import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DependencyList } from "react";
import axios from "axios";

export interface AsyncState<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  reload: () => void;
}

interface Settled<T> {
  key: string;
  data?: T;
  error?: unknown;
}

/**
 * Runs an async loader whenever its dependencies change. Stale requests are
 * aborted, so a slow earlier response can never overwrite a newer one, and
 * `loading` is derived from whether the latest request has settled.
 */
export function useAsync<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  /** Keep showing the previous result while a new one loads (avoids flicker in live search). */
  options: { keepPrevious?: boolean } = {},
): AsyncState<T> {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const key = JSON.stringify([...deps, version]);

  const loaderRef = useRef(loader);
  useLayoutEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    const controller = new AbortController();
    loaderRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSettled({ key, data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) setSettled({ key, error: error ?? "Unknown error" });
      });
    return () => controller.abort();
  }, [key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = settled?.key === key ? settled : null;

  return {
    data: current ? current.data : options.keepPrevious ? settled?.data : undefined,
    error: current?.error ?? null,
    loading: current === null,
    reload,
  };
}
