/*
 * Shared ownership and sale-link helpers for Form 8865 and its schedules.
 */

import { readBusinessPropertySaleFacts } from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";

const TRADE_CATEGORY = "investment_income";
const TRADE_KEY_RE = /^account\.[^.]+\.trades\.[^.]+$/;

/*
 * A joint return includes both spouses' foreign partnerships; a separate return
 * excludes the spouse's own foreign partnerships (26 CFR 1.6038-3(i)).
 */
export function isOwnedOnReturn(
  owner: "taxpayer" | "spouse" | undefined,
  inputs: ResolverInputs,
): boolean {
  return filingStatusOf(inputs) === "married_filing_jointly" || owner !== "spouse";
}

/*
 * True when `saleKey` names a recorded Form 4797 (business_property_sale.<slug>)
 * or Form 8949 (account.<slug>.trades.<id>) fact on the return.
 */
export function hasRecordedSaleFact(
  facts: ResolverInputs["facts"],
  saleKey: string | undefined,
): boolean {
  if (saleKey === undefined || saleKey.trim() === "") return false;
  const { sales } = readBusinessPropertySaleFacts(facts);
  if (sales.some((sale) => sale.key === saleKey)) return true;
  return facts.some(
    (row) => row.category === TRADE_CATEGORY && row.key === saleKey && TRADE_KEY_RE.test(row.key),
  );
}
