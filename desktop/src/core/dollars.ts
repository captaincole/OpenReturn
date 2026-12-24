/* Whole-dollar display for dashboards and workpapers; null renders as an em-dash. */
export function formatWholeDollars(amount: number | null): string {
  if (amount === null) return "—";
  const rounded = Math.round(amount);
  return rounded < 0
    ? `-$${Math.abs(rounded).toLocaleString("en-US")}`
    : `$${rounded.toLocaleString("en-US")}`;
}

/* Compact dollar axis label ($192k, $1.25M, -$1k). */
export function formatCompactDollars(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}k`;
  return `${sign}$${Math.round(abs)}`;
}

/* Signed whole-dollar delta (+$4,210, -$1,400, $0). */
export function formatPlusMinusDollars(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded > 0) return `+$${rounded.toLocaleString("en-US")}`;
  if (rounded < 0) return `-$${Math.abs(rounded).toLocaleString("en-US")}`;
  return "$0";
}
