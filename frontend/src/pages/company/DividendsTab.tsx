import { DividendChart } from "../../components/company/Charts";
import { ErrorState, LoadingBlock, Section, StateMessage, StatCard } from "../../components/ui";
import { useAsync } from "../../hooks/useAsync";
import { formatDate, formatPercent, formatPrice } from "../../lib/format";
import { marketApi } from "../../services";
import { useCompany } from "./useCompany";

export default function DividendsTab() {
  const { symbol, companyName } = useCompany();
  const { data, error, loading, reload } = useAsync((signal) => marketApi.dividends(symbol, signal), [symbol]);

  if (loading) return <div className="card"><LoadingBlock rows={6} /></div>;
  if (error) return <div className="card"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data?.length) {
    return (
      <div className="card">
        <StateMessage title="No dividend history" message={`${companyName} hasn't paid a dividend in the period covered.`} />
      </div>
    );
  }

  const latest = data[data.length - 1];
  const yearAgo = data.find((d) => d.date >= `${Number(latest.date.slice(0, 4)) - 1}${latest.date.slice(4)}`);
  const growth = yearAgo && yearAgo.dividend ? latest.dividend / yearAgo.dividend - 1 : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Latest payment" value={formatPrice(latest.dividend)} hint={formatDate(latest.date)} />
        <StatCard
          label="1-year change"
          value={growth === null ? "—" : `${growth >= 0 ? "+" : ""}${formatPercent(growth, 1)}`}
          tone={growth === null ? undefined : growth >= 0 ? "gain" : "loss"}
        />
        <StatCard label="Payments shown" value={data.length} />
        <StatCard label="Yield" value={latest.yield ? `${latest.yield.toFixed(2)}%` : "—"} hint="At time of payment" />
      </div>

      <Section title="Dividend per share" subtitle="Split-adjusted payments over time">
        <div className="p-4">
          <DividendChart data={data} />
        </div>
      </Section>
    </div>
  );
}
