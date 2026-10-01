import { formatPercent } from '../../lib/format';

export interface ProbabilitiesTableProps {
  probabilities: Record<string, number>;
  legend?: Record<string, string>;
}

export function ProbabilitiesTable({ probabilities, legend }: ProbabilitiesTableProps) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-ink-subtle">
          <th scope="col" className="py-1 pr-3 font-medium">
            Outcome
          </th>
          <th scope="col" className="py-1 pr-3 font-medium">
            Probability
          </th>
          <th scope="col" className="py-1 font-medium">
            &nbsp;
          </th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(probabilities).map(([key, value]) => (
          <tr key={key}>
            <th scope="row" className="py-1 pr-3 text-left font-normal text-ink-muted">
              {legend?.[key] ?? key}
            </th>
            <td className="py-1 pr-3 tabular-nums text-ink-muted">{formatPercent(value, 1)}</td>
            <td className="py-1">
              <div className="h-1.5 w-32 rounded bg-surface-muted">
                <div
                  className="h-1.5 rounded bg-brand-600"
                  style={{ width: `${Math.round(value * 100)}%` }}
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
