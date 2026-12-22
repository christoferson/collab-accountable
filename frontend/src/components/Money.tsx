import { formatMoney } from '../utils/money';

export function Money({ amount, className = '' }: { amount: number; className?: string }) {
  return <span className={`font-mono whitespace-nowrap ${className}`}>{formatMoney(amount)}</span>;
}
