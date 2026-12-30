import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { axisText, compactMoney, longMonth, monoAxis, shortMonth, Tip } from '../../components/chartParts';
import { formatMoney } from '../../utils/money';
import type { Forecast } from './api';

/** Expected revenue of each of the six months, with the short amount above each bar. */
export function ForecastChart({ months }: { months: Forecast['months'] }) {
  return (
    <div>
      <p className="mb-1 pl-1 text-[13px] font-semibold text-ink-2" aria-hidden>
        USD
      </p>
      <div
        role="img"
        aria-label="Bar chart of expected revenue each month, in US dollars. The same figures are in the table below."
        className="h-[280px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ top: 28, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-grid)" />
            <XAxis dataKey="month" tickFormatter={shortMonth} tickLine={false} axisLine={false} tick={axisText} />
            <YAxis tickFormatter={compactMoney} tickLine={false} axisLine={false} tick={monoAxis} width={56} />
            <Tooltip
              content={<Tip render={formatMoney} />}
              cursor={{ fill: 'var(--color-chart-cursor)', stroke: 'var(--color-chart-cursor-edge)' }}
            />
            <Bar
              dataKey="expected_revenue"
              fill="var(--color-cerulean)"
              radius={[8, 8, 0, 0]}
              maxBarSize={64}
              // A month with nothing still gets a sliver, so that it gets its "$0" label.
              minPointSize={2}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="expected_revenue"
                position="top"
                formatter={(amount) => compactMoney(Number(amount))}
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  fill: 'var(--color-ink)',
                  fontFamily: 'JetBrains Mono Variable, monospace',
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Expected revenue by month</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Expected revenue</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <td>{longMonth(m.month)}</td>
              <td>{formatMoney(m.expected_revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
