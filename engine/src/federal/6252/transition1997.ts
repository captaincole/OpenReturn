/*
 * The transition rule for installment payments received after May 6, 1997,
 * and on or before August 23, 1999 (26 CFR 1.453-12(c)): the taxpayer could
 * treat less of their gain as unrecaptured section 1250 gain, and only the
 * part treated so reduces what is left to report
 * (irs-1040sd-inst-2025::sec::line-4::b02, line-12::b02). A sale on or after
 * August 24, 1999 has no such payment.
 */

import type { InstallmentSaleFactValue } from "../../facts/index.js";

const FIRST_DAY_AFTER_TRANSITION = "1999-08-24";

/*
 * The sale's unrecaptured section 1250 gain reaches the worksheet (section 1250
 * property with depreciation, held more than 1 year) and its answer is
 * missing: the worksheet amount waits and the sale is asked again.
 */
export function asksTransitionAnswer(sale: InstallmentSaleFactValue, longTerm: boolean): boolean {
  return (
    sale.section1250 === true &&
    longTerm &&
    (sale.depreciationAllowed ?? 0) > 0 &&
    sale.dateSold < FIRST_DAY_AFTER_TRANSITION &&
    sale.gainNotTreatedAsUnrecaptured1997To1999 === undefined
  );
}
