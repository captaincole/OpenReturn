export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatValuePreview(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number") return value.toLocaleString("en-US");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const text = JSON.stringify(value);
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
}

export function verdictMeta(verdict: string | null): {
  label: string;
  bg: string;
  fg: string;
} {
  switch (verdict) {
    case "accurate":
      return { label: "Accurate", bg: "var(--positive-bg)", fg: "var(--positive-fg)" };
    case "inaccurate":
      return { label: "Inaccurate", bg: "var(--danger-bg)", fg: "var(--danger-fg)" };
    case "needs_more_facts":
      return { label: "Needs Facts", bg: "var(--warning-bg)", fg: "var(--warning-fg)" };
    case "review_failed":
      return { label: "Review Failed", bg: "var(--warning-bg)", fg: "var(--warning-fg)" };
    case "pending":
      return { label: "In Review", bg: "var(--bg-subtle)", fg: "var(--text-tertiary)" };
    default:
      return { label: "Not Reviewed", bg: "var(--bg-subtle)", fg: "var(--text-secondary)" };
  }
}

export { modelErrorText } from "../core/modelErrorText";
