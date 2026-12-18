/*
 * Stand-in tokens for ID numbers. A caller may show a model `[SSN-1]` in place of
 * an SSN and swap the real number back in before a fact is written. The engine
 * needs the real digits: it compares SSNs, tests for an ITIN and prints them. A
 * token that reached a fact would print on a form or fail a rule without a word,
 * so the engine refuses one (assertNoPlaceholders, fillFromCatalog).
 *
 * The grammar is `[KIND-n]`. The refusal is wider than the grammar: a model that
 * copies a token badly (`ACCT-1`, `[SSN-01]`, `[acct 1]`) must not get a made-up
 * account number onto line 35d either.
 */

export const PLACEHOLDER_KINDS = ["SSN", "ITIN", "ATIN", "EIN", "TIN", "RTN", "ACCT"] as const;
export type PlaceholderKind = (typeof PLACEHOLDER_KINDS)[number];

/* Global: use with String.replace or matchAll. isPlaceholder and containsPlaceholder need no lastIndex care. */
export const PLACEHOLDER_RE = new RegExp(`\\[(${PLACEHOLDER_KINDS.join("|")})-([1-9]\\d*)\\]`, "g");

const WHOLE = new RegExp(`^${PLACEHOLDER_RE.source}$`);
const ANYWHERE = new RegExp(PLACEHOLDER_RE.source);

/*
 * A token or a near copy of one: a kind word with a small number, with or without
 * brackets, any case, joined by a dash, an underscore or a space ("ACCT-1",
 * "[ssn 2]", "[SSN-01]"); or two to five letters, a dash and a small number in
 * brackets ("[BANK-1]"). A real number has more digits, so "EIN 12-3456789" and
 * "Apt 3" pass.
 */
const TOKEN_LIKE = new RegExp(
  [
    `(?<![A-Za-z0-9])\\[?\\s*(?:${PLACEHOLDER_KINDS.join("|")}|BANK)\\s*[-_ ]?\\s*\\d{1,3}\\s*\\]?(?![A-Za-z0-9-])`,
    `\\[\\s*[A-Za-z]{2,5}\\s*[-_ ]\\s*\\d{1,3}\\s*\\]`,
  ].join("|"),
  "i",
);

/* The whole string is one token. */
export const isPlaceholder = (value: unknown): value is string =>
  typeof value === "string" && WHOLE.test(value);

/* A token anywhere in the string. */
export const containsPlaceholder = (value: unknown): boolean =>
  typeof value === "string" && ANYWHERE.test(value);

/* A token, or a near copy of one, anywhere in the string. */
export const looksLikePlaceholder = (value: unknown): boolean =>
  typeof value === "string" && TOKEN_LIKE.test(value);

/*
 * Each path ("value.employee.ssn", "value.items[2]") under `value` whose string
 * holds a token. `loose` also counts a near copy (looksLikePlaceholder).
 */
export function placeholderPaths(value: unknown, path = "value", loose = false): string[] {
  if (typeof value === "string") {
    return (loose ? looksLikePlaceholder(value) : containsPlaceholder(value)) ? [path] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => placeholderPaths(item, `${path}[${index}]`, loose));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      placeholderPaths(item, `${path}.${key}`, loose),
    );
  }
  return [];
}

/* Names where a token is, never what it stands for or the value around it. */
export class PlaceholderError extends Error {
  readonly locations: string[];
  constructor(where: string, locations: string[]) {
    super(
      `${where}: an ID token (such as [SSN-1]) reached the engine in place of the real number, at ` +
        `${locations.join(", ")}. Record the fact again with the real number.`,
    );
    this.name = "PlaceholderError";
    this.locations = locations;
  }
}

interface RowsWithValues {
  facts: ReadonlyArray<{ key: string; value: unknown }>;
  assumptions?: ReadonlyArray<{ key: string; value: unknown }>;
  decisions: ReadonlyArray<{ decisionKey: string; decision: unknown }>;
}

/*
 * Throws when a fact, assumption or decision value holds a token or a near copy.
 * Pass the current rows only: a newer row with the real number replaces a bad
 * one. Only the values the engine reads are checked: a decision's rationale is
 * the model's own words. The error lists keys and paths only.
 */
export function assertNoPlaceholders(rows: RowsWithValues, where = "evaluateScenario"): void {
  const locations = [
    ...rows.facts.flatMap((row) => placeholderPaths(row.value, `fact ${row.key}`, true)),
    ...(rows.assumptions ?? []).flatMap((row) =>
      placeholderPaths(row.value, `assumption ${row.key}`, true),
    ),
    ...rows.decisions.flatMap((row) =>
      placeholderPaths(row.decision, `decision ${row.decisionKey}`, true),
    ),
  ];
  if (locations.length > 0) throw new PlaceholderError(where, locations);
}
