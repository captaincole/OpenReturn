/*
 * A statutory employee's wages are QBI: "any amounts reported on Form W-2,
 * box 1, other than amounts reported in box 1, if 'Statutory Employee' on Form
 * W-2, box 13, is checked, aren't QBI"
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b04;
 * cfr-26-2025::sec::s1.199a-5::d-1 excepts the payments of section 3121(d)(3)).
 * The income is a trade or business on a Schedule C of its own
 * (irs-1040sc-inst-2025::sec::line-1::b01). The engine files Schedule C for
 * such a W-2 but does not move box 1 onto it yet (schedule-c/bindings.ts), so
 * the W-2 is one QBI row whose QBI is that gap: the deduction follows Schedule
 * C, and is never figured without the wages.
 */

import { isW2FactKey, type W2FactValue } from "../../facts/index.js";
import { factsInCategory, type ResolverInputs } from "../../resolverInputs.js";
import type { QbiBusiness } from "./filingInfo.js";

export const STATUTORY_EMPLOYEE_QBI_GAP =
  "A Form W-2 has box 13 'Statutory employee' checked: its box 1 is QBI through a Schedule C of its own (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b04), and the engine does not move box 1 onto that Schedule C yet.";

/* The row of a statutory employee's W-2: its answers live on no fact, so nothing is asked for it. */
export const isStatutoryEmployeeRow = (business: QbiBusiness): boolean =>
  isW2FactKey(business.factKey);

export function qbiStatutoryEmployees(inputs: ResolverInputs): QbiBusiness[] {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .filter((row) => (row.value as W2FactValue).box13?.statutoryEmployee === true)
    .map((row): QbiBusiness => {
      const w2 = row.value as W2FactValue;
      return {
        factKey: row.key,
        kind: "business",
        owner: w2.owner === "spouse" ? "spouse" : "taxpayer",
        name: w2.employerName ?? "Statutory employee",
        qbiGap: STATUTORY_EMPLOYEE_QBI_GAP,
      };
    });
}
