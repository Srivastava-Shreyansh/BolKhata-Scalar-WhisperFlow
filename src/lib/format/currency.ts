const inrNumberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

/**
 * Formats a numeric amount using Indian numbering (en-IN) without currency symbol.
 */
export function formatNumberIN(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  return inrNumberFormatter.format(amount);
}

/**
 * Formats a numeric amount as Indian Rupees (e.g. ₹1,250 or ₹45.5).
 */
export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0";
  const absFormatted = inrNumberFormatter.format(Math.abs(amount));
  return amount < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}
