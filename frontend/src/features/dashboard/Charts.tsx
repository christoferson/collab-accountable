import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  ComposedChart,
} from 'recharts';
import { format, parse } from 'date-fns';
import { formatMoney } from '../../utils/money';
import type { Dashboard } from './api';

const INK = 'var(--color-ink)';
const INK_2 = 'var(--color-ink-2)';
const GRID = 'var(--color-grid)';
const CERULEAN = 'var(--color-cerulean)';
const SEA_GREEN = 'var(--color-sea-green)';

type Month = Dashboard['months'][number];

const shortMonth = (month: string) => format(parse(month, 'yyyy-MM', new Date()), 'MMM');
const longMonth = (month: string) => format(parse(month, 'yyyy-MM', new Date()), 'MMMM yyyy');

/** 12000 becomes "$12k". The axis says USD, and the tooltip gives the exact amount. */
function compactMoney(amount: number): string {
  if (amount >= 1_000_000) return `$${+(amount / 1_000_000).toFixed(1)}m`;
  if (amount >= 1000) return `$${Math.round(amount / 1000)}k`;
  return `$${amount}`;
}

function Tip({
  active,
  payload,
  label,
  render,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
  render: (value: number) => string;
}) {
  if (!active || !payload?.length || label === undefined) return null;
  return (
    <div className="rounded-control bg-tooltip px-3 py-2 text-sm text-white shadow-panel">
      <p className="font-semibold">{longMonth(label)}</p>
      <p className="font-mono">{render(payload[0].value)}</p>
    </div>
  );
}

const axisText = { fontSize: 13, fill: INK_2 };
const monoAxis = { fontSize: 12, fill: INK_2, fontFamily: 'JetBrains Mono Variable, monospace' };

/** The same figures as the chart, as a table for screen readers. */
function ChartTable({
  caption,
  months,
  column,
  show,
}: {
  caption: string;
  months: Month[];
  column: string;
  show: (m: Month) => string;
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th>Month</th>
          <th>{column}</th>
        </tr>
      </thead>
      <tbody>
        {months.map((m) => (
          <tr key={m.month}>
            <td>{longMonth(m.month)}</td>
            <td>{show(m)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Revenue won each month for the last 6 months. The area under the line is a flat tint. */
export function RevenueChart({ months }: { months: Month[] }) {
  return (
    <div>
      <p className="mb-1 pl-1 text-[13px] font-semibold text-ink-2" aria-hidden>
        USD
      </p>
      <div
        role="img"
        aria-label="Line chart of revenue won each month, in US dollars. The same figures are in the table below."
        className="h-[260px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={months} margin={{ top: 16, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="month" tickFormatter={shortMonth} tickLine={false} axisLine={false} tick={axisText} />
            <YAxis tickFormatter={compactMoney} tickLine={false} axisLine={false} tick={monoAxis} width={56} />
            <Tooltip content={<Tip render={formatMoney} />} cursor={{ stroke: GRID }} />
            <Area
              type="linear"
              dataKey="revenue_won"
              stroke="none"
              fill={CERULEAN}
              fillOpacity={0.14}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="revenue_won"
              stroke={CERULEAN}
              strokeWidth={3.5}
              dot={{ r: 5, fill: 'var(--color-chart-dot)', stroke: CERULEAN, strokeWidth: 3 }}
              activeDot={{ r: 7, fill: CERULEAN }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ChartTable
        caption="Revenue won by month"
        months={months}
        column="Revenue won"
        show={(m) => formatMoney(m.revenue_won)}
      />
    </div>
  );
}

/** Deals won each month for the last 6 months, with the number above each bar. */
export function DealsWonChart({ months }: { months: Month[] }) {
  return (
    <div>
      <div
        role="img"
        aria-label="Bar chart of deals won each month. The same figures are in the table below."
        className="h-[280px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ top: 28, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="month" tickFormatter={shortMonth} tickLine={false} axisLine={false} tick={axisText} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={monoAxis} width={32} />
            <Tooltip
              content={<Tip render={(n) => `${n} ${n === 1 ? 'deal' : 'deals'} won`} />}
              cursor={{ fill: 'var(--color-chart-cursor)', stroke: 'var(--color-chart-cursor-edge)' }}
            />
            <Bar dataKey="deals_won" fill={SEA_GREEN} radius={[8, 8, 0, 0]} maxBarSize={44} isAnimationActive={false}>
              <LabelList
                dataKey="deals_won"
                position="top"
                style={{ fontSize: 14, fontWeight: 700, fill: INK, fontFamily: 'JetBrains Mono Variable, monospace' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartTable caption="Deals won by month" months={months} column="Deals won" show={(m) => String(m.deals_won)} />
    </div>
  );
}
