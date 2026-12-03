/*
 * The home office's gross income limit counts Form 4797 and Form 8949 amounts
 * of the business: "B. Enter any gain derived from the business use of your
 * home and shown on Form 8949 ... or Form 4797"; "D. Enter the total amount of
 * any losses ... shown on Form 8949 ... or Form 4797 that are allocable to the
 * business, but not allocable to the business use of the home"
 * (irs-1040sc-inst-2025::sec::line-1-2::b01; Form 8829 line 8 the same;
 * section 280A(c)(5)). A Form 4797 sale names its business (businessId), but
 * Form 4797 is figured after Schedule C: its passive limit reads Form 8582,
 * which reads Schedule 1 line 3, which is Schedule C line 31. So the engine
 * bounds the loss from the sale facts: a sale cannot lose more than its
 * adjusted basis plus its selling expenses, and only a sale of real property
 * can be of the home and add a gain. businessesOnReturn marks each business a
 * sale names (form4797Sales), and line 30 is a gap only when the limit could
 * change it (lines.ts).
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { readBusinessPropertySaleFacts } from "../../facts/kinds/businessPropertySale.js";
import { atLeast, sum } from "../../money.js";

type FactRow = { key: string; value: unknown; category: string };

const BUSINESS_PREFIX = "business.";

export const FORM_4797_LIMIT_GAP =
  "A Form 4797 sale names this business, and the home office's gross income limit adds the gain from the home's business use and takes off the business's other losses on Form 4797 (irs-1040sc-inst-2025::sec::line-1-2::b01, lines B and D). Those amounts could change line 30 here, and the engine figures Form 4797 after Schedule C.";

/* A sale of real property can be of the home: only its gain can be line B. */
const REAL_PROPERTY = new Set(["section_1250", "land"]);

/* Each business with what its Form 4797 sales can do to the limit; unchanged when no sale names it. */
export function withForm4797Sales<T extends { key: string; value: BusinessFactValue }>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const { sales } = readBusinessPropertySaleFacts(facts);
  if (sales.length === 0) return businesses;
  return businesses.map((business) => {
    const id = business.key.slice(BUSINESS_PREFIX.length);
    const named = sales.filter((sale) => sale.value.businessId === id);
    if (named.length === 0) return business;
    const lossBound = sum(
      ...named.map(({ value }) =>
        atLeast(
          0,
          value.costOrOtherBasis - (value.depreciationAllowed ?? 0) + (value.expenseOfSale ?? 0),
        ),
      ),
    );
    const homeGainPossible = named.some(({ value }) => REAL_PROPERTY.has(value.kind));
    const form4797Sales = { lossBound, homeGainPossible };
    return { ...business, value: { ...business.value, form4797Sales } };
  });
}
