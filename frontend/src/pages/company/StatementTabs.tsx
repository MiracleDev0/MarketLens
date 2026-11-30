import { YearlyBarChart, type SeriesDef } from "../../components/company/Charts";
import { StatementTable, type StatementRow } from "../../components/company/StatementTable";
import { ErrorState, LoadingBlock, Section, StateMessage } from "../../components/ui";
import { useAsync } from "../../hooks/useAsync";
import { formatMoneyCompact, formatPercent, formatPrice } from "../../lib/format";
import type { BalanceSheet, CashFlow, IncomeStatement } from "../../lib/types";
import { marketApi } from "../../services";
import { useCompany } from "./useCompany";

const $ = formatMoneyCompact;

const incomeRows: StatementRow<IncomeStatement>[] = [
  { label: "Revenue", value: (d) => $(d.revenue), strong: true },
  { label: "Cost of revenue", value: (d) => $(d.costOfRevenue) },
  { label: "Gross profit", value: (d) => $(d.grossProfit), strong: true },
  { label: "Gross margin", value: (d) => formatPercent(d.grossMargin, 1) },
  { label: "Operating expenses", value: (d) => $(d.operatingExpenses) },
  { label: "Operating income", value: (d) => $(d.operatingIncome), strong: true },
  { label: "Operating margin", value: (d) => formatPercent(d.operatingMargin, 1) },
  { label: "EBITDA", value: (d) => $(d.ebitda) },
  { label: "Income before tax", value: (d) => $(d.incomeBeforeTax) },
  { label: "Net income", value: (d) => $(d.netIncome), strong: true },
  { label: "Net margin", value: (d) => formatPercent(d.netMargin, 1) },
  { label: "EPS", value: (d) => formatPrice(d.eps) },
  { label: "EPS (diluted)", value: (d) => formatPrice(d.epsDiluted) },
];

const balanceRows: StatementRow<BalanceSheet>[] = [
  { label: "Cash & equivalents", value: (d) => $(d.cashAndEquivalents) },
  { label: "Total current assets", value: (d) => $(d.totalCurrentAssets) },
  { label: "Property, plant & equipment", value: (d) => $(d.propertyPlantEquipment) },
  { label: "Goodwill", value: (d) => $(d.goodwill) },
  { label: "Intangible assets", value: (d) => $(d.intangibleAssets) },
  { label: "Total assets", value: (d) => $(d.totalAssets), strong: true },
  { label: "Total current liabilities", value: (d) => $(d.totalCurrentLiabilities) },
  { label: "Long-term debt", value: (d) => $(d.longTermDebt) },
  { label: "Total debt", value: (d) => $(d.totalDebt) },
  { label: "Total liabilities", value: (d) => $(d.totalLiabilities), strong: true },
  { label: "Retained earnings", value: (d) => $(d.retainedEarnings) },
  { label: "Shareholders' equity", value: (d) => $(d.totalEquity), strong: true },
];

const cashFlowRows: StatementRow<CashFlow>[] = [
  { label: "Net income", value: (d) => $(d.netIncome) },
  { label: "Stock-based compensation", value: (d) => $(d.stockBasedCompensation) },
  { label: "Operating cash flow", value: (d) => $(d.operatingCashFlow), strong: true },
  { label: "Capital expenditure", value: (d) => $(d.capitalExpenditure) },
  { label: "Free cash flow", value: (d) => $(d.freeCashFlow), strong: true },
  { label: "Investing cash flow", value: (d) => $(d.investingCashFlow) },
  { label: "Financing cash flow", value: (d) => $(d.financingCashFlow) },
  { label: "Dividends paid", value: (d) => $(d.dividendsPaid) },
  { label: "Share buybacks", value: (d) => $(d.stockRepurchased) },
  { label: "Net change in cash", value: (d) => $(d.netChangeInCash), strong: true },
];

interface StatementViewProps<T extends { fiscalYear: string; date: string }> {
  title: string;
  load: (symbol: string, signal: AbortSignal) => Promise<T[]>;
  rows: StatementRow<T>[];
  chart: { title: string; series: (SeriesDef & { value: (d: T) => number })[] };
}

function StatementView<T extends { fiscalYear: string; date: string }>({ title, load, rows, chart }: StatementViewProps<T>) {
  const { symbol } = useCompany();
  const { data, error, loading, reload } = useAsync((signal) => load(symbol, signal), [symbol]);

  if (loading) return <div className="card"><LoadingBlock rows={8} /></div>;
  if (error) return <div className="card"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data?.length) return <div className="card"><StateMessage title={`No ${title.toLowerCase()} data`} /></div>;

  const chartData = [...data].reverse().map((d) => ({
    year: d.fiscalYear || d.date.slice(0, 4),
    ...Object.fromEntries(chart.series.map((s) => [s.key, s.value(d)])),
  }));

  return (
    <div className="space-y-6">
      <Section title={chart.title} subtitle="Annual, oldest to newest">
        <div className="p-4">
          <YearlyBarChart data={chartData} series={chart.series} />
        </div>
      </Section>
      <Section title={title} subtitle="Annual reports, most recent first">
        <StatementTable rows={rows} data={data} />
      </Section>
    </div>
  );
}

export function IncomeStatementTab() {
  return (
    <StatementView
      title="Income statement"
      load={marketApi.incomeStatements}
      rows={incomeRows}
      chart={{
        title: "Revenue & profitability",
        series: [
          { key: "revenue", name: "Revenue", color: "#334155", value: (d) => d.revenue },
          { key: "operatingIncome", name: "Operating income", color: "#94a3b8", value: (d) => d.operatingIncome },
          { key: "netIncome", name: "Net income", color: "#059669", value: (d) => d.netIncome },
        ],
      }}
    />
  );
}

export function BalanceSheetTab() {
  return (
    <StatementView
      title="Balance sheet"
      load={marketApi.balanceSheets}
      rows={balanceRows}
      chart={{
        title: "Assets, liabilities & equity",
        series: [
          { key: "assets", name: "Total assets", color: "#334155", value: (d) => d.totalAssets },
          { key: "liabilities", name: "Total liabilities", color: "#d97706", value: (d) => d.totalLiabilities },
          { key: "equity", name: "Equity", color: "#059669", value: (d) => d.totalEquity },
        ],
      }}
    />
  );
}

export function CashFlowTab() {
  return (
    <StatementView
      title="Cash flow statement"
      load={marketApi.cashFlows}
      rows={cashFlowRows}
      chart={{
        title: "Cash generation",
        series: [
          { key: "ocf", name: "Operating cash flow", color: "#334155", value: (d) => d.operatingCashFlow },
          { key: "fcf", name: "Free cash flow", color: "#059669", value: (d) => d.freeCashFlow },
        ],
      }}
    />
  );
}
