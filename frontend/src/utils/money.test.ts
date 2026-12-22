import { describe, expect, it } from 'vitest';
import { formatMoney } from './money';

describe('formatMoney', () => {
  it('shows whole dollars with thousands separators and the currency', () => {
    expect(formatMoney(12500)).toBe('$12,500 USD');
    expect(formatMoney(0)).toBe('$0 USD');
    expect(formatMoney(1234567)).toBe('$1,234,567 USD');
  });
});
