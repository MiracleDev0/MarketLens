import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoneyCompact, formatPrice } from "../../lib/format";

const axis = { stroke: "#94a3b8", fontSize: 12, tickLine: false, axisLine: false } as const;

export interface SeriesDef {
  key: string;
  name: string;
  color: string;
}

/** Grouped bars for values over fiscal years (e.g. revenue vs net income). */
export function YearlyBarChart({ data, series }: { data: Record<string, number | string>[]; series: SeriesDef[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="year" {...axis} />
        <YAxis {...axis} width={64} tickFormatter={(v: number) => formatMoneyCompact(v)} />
        <Tooltip
          cursor={{ fill: "#f1f5f9" }}
          formatter={(v) => formatMoneyCompact(Number(v))}
          contentStyle={{ borderRadius: 8, borderColor: "#e3ded3", fontSize: 13 }}
        />
        <Legend iconType="square" wrapperStyle={{ fontSize: 13 }} itemSorter={() => 0} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} maxBarSize={40} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DividendChart({ data }: { data: { date: string; dividend: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="dividendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#334155" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="date" {...axis} minTickGap={32} tickFormatter={(d: string) => d.slice(0, 7)} />
        <YAxis {...axis} width={56} tickFormatter={(v: number) => `$${v.toFixed(2)}`} />
        <Tooltip
          formatter={(v) => [formatPrice(Number(v)), "Dividend per share"]}
          contentStyle={{ borderRadius: 8, borderColor: "#e3ded3", fontSize: 13 }}
        />
        <Area type="monotone" dataKey="dividend" stroke="#1e293b" strokeWidth={1.75} fill="url(#dividendFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
