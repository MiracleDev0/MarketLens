import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { authStorage, setAuthToken, setUnauthorizedHandler } from "../lib/api";
import type { AuthResponse } from "../lib/types";
import { authApi } from "../services";
import { AuthContext, type AuthContextValue } from "./auth";

/** Reads a stored session, discarding it if the token has expired. */
function loadSession(): AuthResponse | null {
  const session = authStorage.read<AuthResponse>();
  if (!session?.token || new Date(session.expiresAt).getTime() <= Date.now()) {
    authStorage.clear();
    return null;
  }
  return session;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthResponse | null>(() => {
    const stored = loadSession();
    setAuthToken(stored?.token ?? null); // before the first render's requests
    return stored;
  });

  const start = useCallback((response: AuthResponse) => {
    authStorage.write(response);
    setAuthToken(response.token);
    setSession(response);
    return response.user;
  }, []);

  const logout = useCallback((reason?: "expired") => {
    authStorage.clear();
    setAuthToken(null);
    setSession(null);
    if (reason === "expired") toast.error("Your session expired. Please sign in again.");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => logout("expired"));

    // Validate a restored session with the server, and log out when it expires.
    if (!session) return;
    authApi.me().catch(() => undefined);
    const msLeft = new Date(session.expiresAt).getTime() - Date.now();
    const timer = window.setTimeout(() => logout("expired"), Math.min(msLeft, 2_147_000_000));
    return () => window.clearTimeout(timer);
  }, [session, logout]);

  // Keep tabs in sync: signing out in one tab signs out the others.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== authStorage.key) return;
      const next = loadSession();
      setAuthToken(next?.token ?? null);
      setSession(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: !!session,
      isAdmin: session?.user.roles.includes("Admin") ?? false,
      login: async (login, password) => start(await authApi.login(login, password)),
      register: async (username, email, password) => start(await authApi.register(username, email, password)),
      logout,
    }),
    [session, start, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
