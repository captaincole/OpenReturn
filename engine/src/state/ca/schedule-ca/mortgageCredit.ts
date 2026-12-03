/*
 * Schedule CA (540) Part II lines 8a and 8e, column C, with a federal mortgage
 * interest credit: "If you reduced your federal mortgage interest deduction by
 * the amount of your mortgage interest credit (from federal Form 8396 …),
 * increase your California itemized deductions by the same amount. Enter the
 * amount of your federal mortgage interest credit on line 8, column C"
 * (ca-540-sched-ca-inst-2025::sec::line-8-home-mortgage-interest::b01).
 *
 * The amount is Form 8396 line 3, the reduction on federal Schedule A line 8a
 * (irs-1040sa-inst-2025::sec::line-8a::b02). It goes in column C only while
 * federal line 8a prints, so no federal limit (the other column C entry) is
 * open. Line 8e column C adds line 8a's to lines 8b and 8c column C.
 * Without Form 8396 or a line 8b or 8c amount each line keeps its reason.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { numberOrBlank, sumOrBlank } from "../../../money.js";
import { assumedNone, unsupported } from "../../../types.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];

const LINE_8A_WITHOUT_CREDIT =
  "Line 8a col C holds the interest over the federal limit and the mortgage interest credit; federal Schedule A took all of the interest (Pub. 936 Table 1 did not apply) and no Form 8396 credit comes off it.";
const LINE_8E_WITHOUT_CREDIT =
  "Line 8e col C totals lines 8a–8c col C; line 8a col C (the federal limit) is not figured, and lines 8b and 8c col C hold no amount.";

/*
 * Federal lines 8a to 8c took only Pub. 936 Table 1's part of the interest:
 * "California law does not conform. If your deduction was limited under federal
 * law, enter an adjustment on line 8, column C for the amount over the federal
 * limit" (ca-540-sched-ca-inst-2025::sec::line-8-home-mortgage-interest::b01).
 * California's own limits ($1,000,000 of acquisition debt, $100,000 of home
 * equity debt) need the loans' balances by kind, which the engine does not have.
 */
const FEDERAL_LIMIT_APPLIED =
  "Federal Schedule A line 8 took only part of the mortgage interest (Pub. 936 Table 1); column C adds back the amount over the federal limit under California's $1,000,000 acquisition and $100,000 home equity limits, which the engine does not figure.";

const federalLimitApplied = (info: ScheduleCaFilingInfo): boolean =>
  info.mortgageLimitShare !== undefined && info.mortgageLimitShare < 1;

/* Form 8396 line 3 above 0, while the form files and federal line 8a prints. */
function creditAddBack(form: FormAccessor<ScheduleCa>, info: ScheduleCaFilingInfo) {
  if (info.mustFile?.["form-8396"]?.value !== true) return undefined;
  if (numberOrBlank(form["schedule-a.0.line.8a_mortgage_interest_form1098"]) === undefined) {
    return undefined;
  }
  const line3 = numberOrBlank(form["form-8396.0.line.3_interest_times_credit_rate"]);
  return line3 !== undefined && line3 > 0 ? line3 : undefined;
}

export const mortgageCreditBindings: Bindings = {
  "4.page2.interest_8a_additions": (form, info) => {
    if (federalLimitApplied(info)) return unsupported(FEDERAL_LIMIT_APPLIED);
    // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts)
    return creditAddBack(form, info) ?? assumedNone(LINE_8A_WITHOUT_CREDIT);
  },
  /*
   * MANUAL EDIT: line 8e column C adds lines 8a to 8c column C; lines 8b and
   * 8c column C are the stated amounts over the federal limit (partIIStated.ts).
   * With none of the three, the line keeps its reason (line 8a's gap counts 0).
   */
  "4.page2.interest_8e_additions": (form, info) => {
    if (federalLimitApplied(info)) return unsupported(FEDERAL_LIMIT_APPLIED);
    const rows = [
      creditAddBack(form, info),
      numberOrBlank(form["4.page2.interest_8b_additions"]),
      numberOrBlank(form["4.page2.interest_8c_additions"]),
    ];
    // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
    if (rows.every((row) => row === undefined)) return assumedNone(LINE_8E_WITHOUT_CREDIT);
    return sumOrBlank(...rows);
  },
};
