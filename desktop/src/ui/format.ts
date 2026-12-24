import type { EngineEvaluationSummary } from "../engine/engineClient";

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

/** Where a return stands: with every answer in, the engine can still be unable to figure its result. */
export function returnStatus(
  summary: Pick<EngineEvaluationSummary, "readyToFile" | "notHandled"> | null | undefined,
): "Ready for review" | "Unfinished" | "In progress" {
  if (summary?.readyToFile) return "Ready for review";
  return summary?.notHandled.length ? "Unfinished" : "In progress";
}

export const UNFINISHED_NOTE = "OpenReturn cannot figure the result of this return yet.";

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

const UNREACHABLE_PREFIX = "error sending request for url (";

/** Turns a failed model request into words a person can act on. */
export function modelErrorText(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (!message.startsWith(UNREACHABLE_PREFIX)) return message;
  const address = message.slice(UNREACHABLE_PREFIX.length).split(")")[0];
  const host = address.split("/").slice(0, 3).join("/");
  return `The model server at ${host} did not answer. Check that it is on and on this network, or pick another model in Settings.`;
}
