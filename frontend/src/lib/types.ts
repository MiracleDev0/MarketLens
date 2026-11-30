// Mirrors the DTOs in backend/MarketLens.Api/Dtos.

export interface User {
  id: string;
  username: string;
  email: string;
  roles: string[];
}

export interface AuthResponse {
  user: User;
  token: string;
  expiresAt: string;
}

export interface Stock {
  id: number;
  symbol: string;
  companyName: string;
  price: number;
  lastDividend: number;
  industry: string;
  sector: string;
  marketCap: number;
  logoUrl: string | null;
  updatedAt: string;
}

export interface PortfolioItem {
  stock: Stock;
  addedAt: string;
}

export interface Comment {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
  createdBy: string;
  symbol: string;
}

export interface SearchResult {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  exchangeFullName: string;
}

export interface CompanyProfile {
  symbol: string;
  companyName: string;
  price: number;
  change: number;
  changePercentage: number;
  marketCap: number;
  beta: number;
  lastDividend: number;
  range: string;
  currency: string;
  exchange: string;
  industry: string;
  sector: string;
  country: string;
  ceo: string;
  website: string;
  description: string;
  fullTimeEmployees: string | null;
  ipoDate: string | null;
  logoUrl: string | null;
}

export interface KeyMetrics {
  marketCap: number | null;
  enterpriseValue: number | null;
  peRatio: number | null;
  priceToBook: number | null;
  evToEbitda: number | null;
  currentRatio: number | null;
  debtToEquity: number | null;
  returnOnEquity: number | null;
  returnOnAssets: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  dividendYield: number | null;
  freeCashFlowYield: number | null;
  bookValuePerShare: number | null;
  freeCashFlowPerShare: number | null;
}

export interface IncomeStatement {
  date: string;
  fiscalYear: string;
  period: string;
  revenue: number;
  costOfRevenue: number;
  grossProfit: number;
  operatingExpenses: number;
  operatingIncome: number;
  incomeBeforeTax: number;
  netIncome: number;
  ebitda: number;
  eps: number;
  epsDiluted: number;
  grossMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
}

export interface BalanceSheet {
  date: string;
  fiscalYear: string;
  cashAndEquivalents: number;
  totalCurrentAssets: number;
  propertyPlantEquipment: number;
  goodwill: number;
  intangibleAssets: number;
  totalAssets: number;
  totalCurrentLiabilities: number;
  longTermDebt: number;
  totalDebt: number;
  totalLiabilities: number;
  retainedEarnings: number;
  totalEquity: number;
}

export interface CashFlow {
  date: string;
  fiscalYear: string;
  netIncome: number;
  stockBasedCompensation: number;
  operatingCashFlow: number;
  capitalExpenditure: number;
  freeCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  dividendsPaid: number;
  stockRepurchased: number;
  netChangeInCash: number;
}

export interface Peer {
  symbol: string;
  companyName: string;
  price: number | null;
  marketCap: number | null;
}

export interface Filing {
  formType: string;
  filingDate: string;
  link: string;
}

export interface Dividend {
  date: string;
  dividend: number;
  yield: number | null;
}
