/*
 * The engine reads most typed answers by their key alone. It reads these only under their own
 * category, and skips them without a word under another one. A person who adds a fact in the
 * Ledger knows the key that the return asks for, not its category.
 */
const CATEGORY_BY_START: Record<string, string> = {
  "additional_taxes.": "other",
  "ca_540.": "state_local_tax",
  "ca_540nr.": "state_local_tax",
  "ca_passive.": "rental",
  "ca_rdp.": "other",
  "international_boycott.": "foreign",
  "self_employment.": "self_employment",
};

/* What the taxpayer states about one sale, next to the sale's own key. */
const SALE_ANSWER = /^account\..+\.trades\..+\.(reported_basis|california_basis|quantity)$/;

/** The category that the engine reads a key under, or the typed one where any will do. */
export function categoryFor(key: string, typed: string): string {
  if (SALE_ANSWER.test(key)) return "capital_gains";
  const start = Object.keys(CATEGORY_BY_START).find((each) => key.startsWith(each));
  return start ? CATEGORY_BY_START[start] : typed || "other";
}
