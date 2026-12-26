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

const UNREACHABLE_PREFIX = "error sending request for url (";
/* The kernel's words for an answer that broke off, and for a refusal (src-tauri/src/llm_proxy.rs). */
const BROKE_OFF = /^(error decoding response body|request or response body error)/;
const REFUSED = /^Provider returned HTTP ((\d+): .*)$/s;

/*
 * What to do about a refusal, by its status, its error code or the first words of the server's
 * sentence. Only the first words: the sentence may quote the conversation. The first match counts.
 */
const REFUSALS: [RegExp, string][] = [
  [
    /^402|"insufficient_quota"|: ?"Your credit balance is too low/,
    "Your account with the model provider has no credit left. Add credit on the provider's website, then try again.",
  ],
  [
    /^413|"context_length_exceeded"|: ?"(Request too large|prompt is too long|This model's maximum context length)/,
    "The conversation or the document is too large for this model, or for your account with its provider. Pick another model in Settings.",
  ],
  [/^401/, "The model server did not accept the API key. Check the key in Settings."],
  [
    /^404/,
    "The model server does not know this model, or its address is wrong. Check both in Settings.",
  ],
];

/* The server's own sentence, not its JSON. The kernel cuts a long body, so it may not parse. */
function serverSentence(refusal: string): string | undefined {
  const text = /"(?:message|error(?!.*"message"))"\s*:\s*("(?:[^"\\]|\\.)+)/s.exec(refusal)?.[1];
  try {
    return text && (JSON.parse(`${text}"`) as string);
  } catch {
    return text?.slice(1);
  }
}

function refusalText(refusal: string, status: number): string {
  const known = REFUSALS.find(([pattern]) => pattern.test(refusal));
  if (known) return known[1];
  let problem = `The model server refused the request (HTTP ${status}).`;
  if (status === 429) problem = "You reached the model provider's limit for now. Try again later.";
  if (status >= 500)
    problem = `The model server has a problem of its own (HTTP ${status}). Try again in a few minutes.`;
  const sentence = serverSentence(refusal);
  return sentence ? `${problem} It said: ${sentence}` : problem;
}

/** Turns a failed model request into words a person can act on. */
export function modelErrorText(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  const refusal = REFUSED.exec(message);
  if (refusal) return refusalText(refusal[1], Number(refusal[2]));
  if (BROKE_OFF.test(message))
    return "The connection to the model server broke before the answer was complete. Try again.";
  if (!message.startsWith(UNREACHABLE_PREFIX)) return message;
  const address = message.slice(UNREACHABLE_PREFIX.length).split(")")[0];
  const host = address.split("/").slice(0, 3).join("/");
  return `The model server at ${host} did not answer. Check that it is on and on this network, or pick another model in Settings.`;
}
