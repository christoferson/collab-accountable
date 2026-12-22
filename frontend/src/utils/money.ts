/** Money is whole US dollars and is always shown with its currency, e.g. "$12,500 USD". */
export function formatMoney(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')} USD`;
}
