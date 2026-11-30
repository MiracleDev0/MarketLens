import type { ReactNode } from "react";

export interface StatementRow<T> {
  label: string;
  value: (item: T) => ReactNode;
  /** Visually emphasise totals. */
  strong?: boolean;
  hint?: string;
}

/**
 * Financial statements read best transposed: line items down the side, fiscal
 * years across the top, most recent first.
 */
export function StatementTable<T extends { fiscalYear: string; date: string }>({ rows, data }: {
  rows: StatementRow<T>[];
  data: T[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-rule bg-slate-50/70">
            <th scope="col" className="sticky left-0 bg-slate-50 px-5 py-3 text-left font-medium text-slate-500">
              Fiscal year
            </th>
            {data.map((d) => (
              <th key={d.date} scope="col" className="px-5 py-3 text-right font-semibold whitespace-nowrap text-slate-700">
                FY {d.fiscalYear || d.date.slice(0, 4)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.label} className={row.strong ? "bg-slate-50" : ""}>
              <th
                scope="row"
                title={row.hint}
                className={`sticky left-0 px-5 py-3 text-left whitespace-nowrap ${
                  row.strong ? "bg-slate-50 font-semibold text-slate-900" : "bg-white font-normal text-slate-600"
                }`}
              >
                {row.label}
              </th>
              {data.map((d) => (
                <td
                  key={d.date}
                  className={`num px-5 py-3 text-right font-mono text-[13px] whitespace-nowrap ${row.strong ? "font-medium text-slate-900" : "text-slate-600"}`}
                >
                  {row.value(d)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
