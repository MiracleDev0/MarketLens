import { api } from "../lib/api";
import type {
  AuthResponse,
  BalanceSheet,
  CashFlow,
  Comment,
  CompanyProfile,
  Dividend,
  Filing,
  IncomeStatement,
  KeyMetrics,
  Peer,
  PortfolioItem,
  SearchResult,
  User,
} from "../lib/types";

const s = (symbol: string) => encodeURIComponent(symbol.toUpperCase());

export const authApi = {
  login: (login: string, password: string) =>
    api.post<AuthResponse>("/account/login", { login, password }).then((r) => r.data),
  register: (username: string, email: string, password: string) =>
    api.post<AuthResponse>("/account/register", { username, email, password }).then((r) => r.data),
  me: () => api.get<User>("/account/me").then((r) => r.data),
};

// Search results rarely change, so remember them for the session. Typing
// "app", deleting a letter and retyping it doesn't hit the network again.
const searchCache = new Map<string, SearchResult[]>();

export const marketApi = {
  search: async (query: string, signal?: AbortSignal) => {
    const key = query.trim().toLowerCase();
    const cached = searchCache.get(key);
    if (cached) return cached;
    const { data } = await api.get<SearchResult[]>("/market/search", { params: { query: query.trim() }, signal });
    searchCache.set(key, data);
    return data;
  },
  profile: (symbol: string, signal?: AbortSignal) =>
    api.get<CompanyProfile>(`/market/${s(symbol)}/profile`, { signal }).then((r) => r.data),
  metrics: (symbol: string, signal?: AbortSignal) =>
    api.get<KeyMetrics>(`/market/${s(symbol)}/metrics`, { signal }).then((r) => r.data),
  incomeStatements: (symbol: string, signal?: AbortSignal) =>
    api.get<IncomeStatement[]>(`/market/${s(symbol)}/income-statement`, { signal }).then((r) => r.data),
  balanceSheets: (symbol: string, signal?: AbortSignal) =>
    api.get<BalanceSheet[]>(`/market/${s(symbol)}/balance-sheet`, { signal }).then((r) => r.data),
  cashFlows: (symbol: string, signal?: AbortSignal) =>
    api.get<CashFlow[]>(`/market/${s(symbol)}/cash-flow`, { signal }).then((r) => r.data),
  peers: (symbol: string, signal?: AbortSignal) =>
    api.get<Peer[]>(`/market/${s(symbol)}/peers`, { signal }).then((r) => r.data),
  dividends: (symbol: string, signal?: AbortSignal) =>
    api.get<Dividend[]>(`/market/${s(symbol)}/dividends`, { signal }).then((r) => r.data),
  filings: (symbol: string, signal?: AbortSignal) =>
    api.get<Filing[]>(`/market/${s(symbol)}/filings`, { signal }).then((r) => r.data),
};

export const portfolioApi = {
  list: () => api.get<PortfolioItem[]>("/portfolio").then((r) => r.data),
  add: (symbol: string) => api.post<PortfolioItem>("/portfolio", { symbol }).then((r) => r.data),
  remove: (symbol: string) => api.delete(`/portfolio/${s(symbol)}`),
};

export const commentsApi = {
  list: (symbol: string, signal?: AbortSignal) =>
    api.get<Comment[]>(`/comments/${s(symbol)}`, { signal }).then((r) => r.data),
  create: (symbol: string, title: string, content: string) =>
    api.post<Comment>(`/comments/${s(symbol)}`, { title, content }).then((r) => r.data),
  update: (id: number, title: string, content: string) =>
    api.put<Comment>(`/comments/${id}`, { title, content }).then((r) => r.data),
  remove: (id: number) => api.delete(`/comments/${id}`),
};
