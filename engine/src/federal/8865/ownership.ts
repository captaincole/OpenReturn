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

/*
 * A gain a Form 8865 schedule reports (Schedule H column (d), Schedule O
 * column (g)) is the filer's gain on a disposition of one property: an
 * acceleration event recognizes the gain "if the section 721(c) partnership
 * had sold the section 721(c) property immediately before the acceleration
 * event for fair market value" (cfr-26-2025::sec::s1.721(c)-4::c-1), section
 * 721(b) denies nonrecognition to the "gain realized on a transfer of
 * property" (usc-26-2025::sec::s721::b), and section 904(f)(3) recognizes
 * income "by reason of such disposition" (usc-26-2025::sec::s904::f-3-A). The
 * schedules only report it; it is reported where a disposition of that
 * property is reported, Form 4797 for business property or Form 8949 for a
 * capital asset, and the schedule names that fact (reportedOnSaleKey). The key
 * to wait on while the link is missing: the schedule's own fact while it names
 * no sale, the named key while that sale is not recorded; undefined once the
 * sale is on the return.
 *
 * DECISION (2026-12-11, by the author, 8865-4): the gain is entered as a sale
 * of the property that the taxpayer states, and the schedule never reports it
 * by itself. Schedule H column (d) asks only for "the amount of the gain
 * recognized by the U.S. transferor" (irs-8865-inst-2025::sec::part-i-3::b03)
 * and Schedule O column (g) for "the amount of gain, if any, recognized on the
 * transfer" (irs-8865-inst-2025::sec::part-i-4::b02); neither says which line
 * of the return takes it. The regulation measures the gain by a sale of the
 * property (cfr-26-2025::sec::s1.721(c)-4::c-1), so its character is the
 * property's (section 1231, recapture, or capital), which no schedule states.
 * The engine follows the sale: the taxpayer records the Form 4797 or Form 8949
 * sale, and the event names it.
 */
export function saleLinkWaitsOn(
  facts: ResolverInputs["facts"],
  saleKey: string | undefined,
  scheduleFactKey: string,
): string | undefined {
  if (saleKey === undefined || saleKey.trim() === "") return scheduleFactKey;
  return hasRecordedSaleFact(facts, saleKey) ? undefined : saleKey;
}
