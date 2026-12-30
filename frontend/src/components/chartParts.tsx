import { format, parse } from 'date-fns';

/** What the charts share: month names, short money for the axis, axis text and the tooltip. */

const INK_2 = 'var(--color-ink-2)';

export const shortMonth = (month: string) => format(parse(month, 'yyyy-MM', new Date()), 'MMM');
export const longMonth = (month: string) => format(parse(month, 'yyyy-MM', new Date()), 'MMMM yyyy');

/** 12000 becomes "$12k". The axis says USD, and the tooltip gives the exact amount. */
export function compactMoney(amount: number): string {
  if (amount >= 1_000_000) return `$${+(amount / 1_000_000).toFixed(1)}m`;
  if (amount >= 1000) return `$${Math.round(amount / 1000)}k`;
  return `$${amount}`;
}

export function Tip({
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

export const axisText = { fontSize: 13, fill: INK_2 };
export const monoAxis = { fontSize: 12, fill: INK_2, fontFamily: 'JetBrains Mono Variable, monospace' };
