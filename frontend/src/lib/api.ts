import axios, { AxiosError } from "axios";

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "http://localhost:5298";

const TOKEN_KEY = "marketlens.auth";

/** Shared axios instance for the MarketLens API. */
export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 20_000,
});

let currentToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  currentToken = token;
}

/** Called once by the AuthProvider so an expired session logs the user out everywhere. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

api.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && currentToken) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

export const authStorage = {
  key: TOKEN_KEY,
  read<T>(): T | null {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  write(value: unknown) {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(value));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

/** Shape of ASP.NET Core ProblemDetails responses. */
interface ProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  code?: string;
  errors?: Record<string, string[]>;
}

const friendlyCodes: Record<string, string> = {
  market_data_not_configured:
    "Market data isn't configured on the server yet. Add an FMP API key to the backend to enable it.",
  market_data_not_available: "This data isn't included in the current market data plan.",
  market_data_rate_limited: "The daily market data limit has been reached. Please try again later.",
  market_data_upstream: "The market data provider is having trouble right now. Please try again shortly.",
};

export function getProblem(error: unknown): ProblemDetails | null {
  if (axios.isAxiosError(error) && error.response?.data && typeof error.response.data === "object") {
    return error.response.data as ProblemDetails;
  }
  return null;
}

export function getErrorStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? (error.response?.status ?? null) : null;
}

/** Field-level validation errors keyed by lower-camel field name. */
export function getFieldErrors(error: unknown): Record<string, string> {
  const errors = getProblem(error)?.errors ?? {};
  return Object.fromEntries(
    Object.entries(errors).map(([key, messages]) => [
      key ? key.charAt(0).toLowerCase() + key.slice(1) : "form",
      messages[0],
    ]),
  );
}

/** A human-readable message for any API error. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error) && !error.response) {
    return `Can't reach the MarketLens API at ${API_URL}. Is the backend running?`;
  }
  const problem = getProblem(error);
  if (problem?.code && friendlyCodes[problem.code]) return friendlyCodes[problem.code];
  if (problem?.errors) {
    const first = Object.values(problem.errors)[0]?.[0];
    if (first) return first;
  }
  if (getErrorStatus(error) === 429) return "Too many requests. Please slow down and try again in a minute.";
  return problem?.detail ?? problem?.title ?? fallback;
}
