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
 * Brackets make a short label such as [BANK-1] suspect. Outside brackets,
 * a BANK label needs a dash or underscore, so "Bank 1" and full numbers such
 * as "SSN 666 12 3456" pass. A complete token can have an index of any length.
 */
const KIND = `(?:${PLACEHOLDER_KINDS.join("|")})`;
const BARE_LABEL = String.raw`(?:${KIND}\s*(?:[-_]\s*)?|BANK\s*[-_]\s*)`;
const TOKEN_LIKE = new RegExp(
  [
    String.raw`\[\s*${KIND}\s*(?:[-_]\s*)?\d+\s*\]`,
    String.raw`\[\s*[A-Za-z]{2,5}(?:\s*[-_]\s*|\s+)\d{1,3}\s*\]`,
    String.raw`(?<![A-Za-z0-9])${BARE_LABEL}\d{1,3}(?![A-Za-z0-9]|[.\s-]+\d)`,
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
  typeof value === "string" &&
  (containsPlaceholder(value) || TOKEN_LIKE.test(value.replace(/[\p{Pd}\u2212]/gu, "-")));

/*
 * A property name can itself hold an ID. Check it and identify it by position
 * so neither the name nor the surrounding text reaches an error or a log.
 */
export function placeholderPaths(value: unknown, path = "value", loose = false): string[] {
  const matches = loose ? looksLikePlaceholder : containsPlaceholder;
  if (typeof value === "string") return matches(value) ? [path] : [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => placeholderPaths(item, `${path}[${index}]`, loose));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item], index) => {
      const field = `${path}.fields[${index}]`;
      const paths = placeholderPaths(item, field, loose);
      return matches(key) ? [`${field}.key`, ...paths] : paths;
    });
  }
  return [];
}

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

/* A binding or formatter can create a token from parts that passed on input. */
export function assertNoPlaceholderValue(value: unknown, where: string): void {
  const paths = placeholderPaths(value, "value", true);
  if (paths.length > 0) throw new PlaceholderError(where, paths);
}

interface ValueRow {
  key: string;
  value: unknown;
}

interface RowsWithValues {
  facts: ReadonlyArray<ValueRow>;
  assumptions?: ReadonlyArray<ValueRow>;
  decisions: ReadonlyArray<{
    decisionKey: string;
    decision: unknown;
    supportingFactKeys?: readonly string[];
  }>;
}

function rowPaths(rows: ReadonlyArray<ValueRow>, kind: string): string[] {
  return rows.flatMap((row, index) => [
    ...placeholderPaths(row.key, `${kind}[${index}].key`, true),
    ...placeholderPaths(row.value, `${kind}[${index}].value`, true),
  ]);
}

/* Only current rows count. A newer row with the real number replaces a bad one. */
export function assertNoPlaceholders(rows: RowsWithValues, where = "evaluateScenario"): void {
  const locations = [
    ...rowPaths(rows.facts, "fact"),
    ...rowPaths(rows.assumptions ?? [], "assumption"),
    ...rows.decisions.flatMap((row, index) => [
      ...placeholderPaths(row.decisionKey, `decision[${index}].decisionKey`, true),
      ...placeholderPaths(row.decision, `decision[${index}].decision`, true),
      ...placeholderPaths(row.supportingFactKeys, `decision[${index}].supportingFactKeys`, true),
    ]),
  ];
  if (locations.length > 0) throw new PlaceholderError(where, locations);
}
