const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (amount: number) => formatter.format(amount);

const toCents = (amount: number) => Math.round(amount * 100);

/** Sums in integer cents to avoid floating-point drift. */
export function calculateTotal(lines: readonly { price: number; quantity: number }[]): number {
  return lines.reduce((sum, line) => sum + toCents(line.price) * line.quantity, 0) / 100;
}
