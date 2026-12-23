/*
 * Stand-in tokens for ID numbers. A caller may show a model `[SSN-1]` in place of
 * an SSN and swap the real number back in before a fact is written. The engine
 * needs the real digits: it compares SSNs, tests for an ITIN and prints them. A
 * token that reached a fact would print on a form or fail a rule without a word,
 * so the engine refuses one in two places: the current rows of a return
 * (assertNoPlaceholders) and a value about to be printed (fillFromCatalog).
 *
 * The refusal is the grammar `[KIND-n]` and nothing wider: a kind, a number, and
 * a letter when the same value was written another way (`[SSN-1]`, `[SSN-1b]`).
 * A birth date also shows its year (`[DOB-1982-1]`), for the questions that turn on it.
 * An exact token is never real tax data. Anything looser is: a payer named "US Bank 401(k) Plan"
 * gets the key `us-bank-401-k-plan`, and a note may say "see [Box 12]". A token
 * the model copied badly (`ACCT-1`, `[SSN-01]`) is for the caller to refuse, in
 * the fields that hold an ID, where it knows which those are.
 */

/* The one list of kinds. Build every pattern for a token from it. */
export const PLACEHOLDER_KINDS = [
  "SSN",
  "ITIN",
  "ATIN",
  "EIN",
  "TIN",
  "RTN",
  "ACCT",
  "ID",
  "PHONE",
  "EMAIL",
  "DOB",
  "ADDR",
  "CITY",
  "ZIP",
  "NAME",
  "ORG",
] as const;
export type PlaceholderKind = (typeof PLACEHOLDER_KINDS)[number];

/* What may stand between a token's kind and its number: the year, in a birth date's only. */
export const PLACEHOLDER_YEAR = String.raw`(?:(?<=DOB-)\d{4}-)?`;

/* Global: use with String.replace or matchAll. */
export const PLACEHOLDER_RE = new RegExp(
  `\\[(${PLACEHOLDER_KINDS.join("|")})-${PLACEHOLDER_YEAR}([1-9]\\d*)([a-z]{0,2})\\]`,
  "g",
);

/* A copy without the global flag: `test` on a global regex remembers where it stopped. */
const ANYWHERE = new RegExp(PLACEHOLDER_RE.source);

/* A token anywhere in the string. */
export const containsPlaceholder = (value: unknown): boolean =>
  typeof value === "string" && ANYWHERE.test(value);

/*
 * Where the tokens are under `value`, property names included: a fact key or a
 * field name can hold one too. Each place is named by position, so neither a
 * name nor the text around a token reaches an error or a log.
 */
export function placeholderPaths(value: unknown, path = "value"): string[] {
  if (typeof value === "string") return containsPlaceholder(value) ? [path] : [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => placeholderPaths(item, `${path}[${index}]`));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item], index) => {
      const field = `${path}.fields[${index}]`;
      const paths = placeholderPaths(item, field);
      return containsPlaceholder(key) ? [`${field}.key`, ...paths] : paths;
    });
  }
  return [];
}

export class PlaceholderError extends Error {
  readonly locations: string[];
  constructor(where: string, locations: string[]) {
    super(
      `${where}: an ID token (such as [SSN-1]) reached the engine in place of the real value, at ` +
        `${locations.join(", ")}. Record the fact again with the real value.`,
    );
    this.name = "PlaceholderError";
    this.locations = locations;
  }
}

/* One value on its way to a form. */
export function assertNoPlaceholderValue(value: unknown, where: string): void {
  const paths = placeholderPaths(value);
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
    ...placeholderPaths(row.key, `${kind}[${index}].key`),
    ...placeholderPaths(row.value, `${kind}[${index}].value`),
  ]);
}

/* Only current rows count. A newer row with the real number replaces a bad one. */
export function assertNoPlaceholders(rows: RowsWithValues, where = "evaluateScenario"): void {
  const locations = [
    ...rowPaths(rows.facts, "fact"),
    ...rowPaths(rows.assumptions ?? [], "assumption"),
    ...rows.decisions.flatMap((row, index) => [
      ...placeholderPaths(row.decisionKey, `decision[${index}].decisionKey`),
      ...placeholderPaths(row.decision, `decision[${index}].decision`),
      ...placeholderPaths(row.supportingFactKeys, `decision[${index}].supportingFactKeys`),
    ]),
  ];
  if (locations.length > 0) throw new PlaceholderError(where, locations);
}
