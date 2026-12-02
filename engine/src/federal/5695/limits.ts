/*
 * The two limits based on tax liability (lines 14 and 31). Each reads the
 * other forms' lines by full id. A credit the worksheet subtracts that is an
 * engine gap makes the limit a gap with its reason: the accessor reads a gap
 * as blank, and a blank would raise the limit.
 */

import type { FormAccessor } from "../../defineForm.js";
import { numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { foreignTaxCreditGap } from "../1116/credit.js";
import { dependentCareCreditGap } from "../2441/creditGap.js";
import { files2555 } from "../2555/results.js";
import { mortgageCreditGap } from "../8396/creditGap.js";
import type { Form8801CreditInfo } from "../8801/credit.js";
import { line6cFrom8839 } from "../8839/receivers.js";
import { homebuyerCreditGap } from "../8859/creditLimit.js";
import { nonrefundableCreditGap } from "../8863/credit.js";
import { creditGap } from "../8880/credit.js";
import { cleanVehicleCreditGap } from "../8936/credit.js";
import { line6lGap } from "../8978/receivers.js";
import { worksheetBLine14 } from "../schedule-8812/worksheetB.js";
import type { Form5695FilingInfo } from "./filingInfo.js";
import { cleanEnergyLimit } from "./partI.js";

type Lines = FormAccessor<object>;
export type LimitInfo = Form5695FilingInfo & Form8801CreditInfo;

const LINE_32 = "form-5695.3.line.32";

/* The gaps of the Schedule 3 credits both worksheets subtract (lines 1, 2, 3, 4 and 6l). */
export function sharedCreditGap(form: Lines, info: LimitInfo): string | undefined {
  return (
    line6lGap(info) ??
    foreignTaxCreditGap(form, info) ??
    dependentCareCreditGap(form, info) ??
    nonrefundableCreditGap(form, info)?.reason ??
    creditGap(form, info)?.reason
  );
}

/*
 * The worksheet's "Child tax credit or credit for other dependents, Form 1040
 * ... line 19*": "Include the amount in the instructions for Schedule 8812
 * (Form 1040), Credit Limit Worksheet B, line 14, instead ... if the
 * instructions for Schedule 8812 (Form 1040) direct you to complete Credit
 * Limit Worksheet B" (irs-5695-inst-2025::sec::residential-clean-energy-credit-limit::b02).
 * Worksheet B applies with a qualifying child under 17 and no Form 2555
 * (irs-1040s8-inst-2025::sec::line-21::b03), as Form 8396 reads it.
 */
function childCredit(form: Lines, info: LimitInfo): number | Unsupported | undefined {
  const children = sum(form["schedule-8812.0.line.4_qualifying_children_under_17"]) > 0;
  if (children && !files2555(info)) return worksheetBLine14(form, info);
  return sum(form["form-1040.line.19"]);
}

/* The gaps of the credits only line 14's worksheet subtracts (lines 6c, 6f, 6g, 6h and 6m). */
function partIOnlyGap(form: Lines, info: LimitInfo): string | undefined {
  const adoption = line6cFrom8839(form, info)?.value;
  return (
    cleanVehicleCreditGap(form, info) ??
    mortgageCreditGap(form, info) ??
    (typeof adoption === "object" ? adoption.reason : undefined) ??
    homebuyerCreditGap(form, info)
  );
}

/*
 * Line 14, the Residential Clean Energy Credit Limit Worksheet
 * (irs-5695-inst-2025::sec::residential-clean-energy-credit-limit::b01, b02):
 * Form 1040 line 18 less Schedule 3 lines 6l, 1, 2, 6d, 3 and 4, Form 5695
 * line 32, Schedule 3 lines 6m and 6f, the child tax credit, and Schedule 3
 * lines 6g, 6c and 6h. Blank while line 18 waits.
 */
export function partILimitOf(form: Lines, info: LimitInfo): number | Unsupported | undefined {
  const gap = sharedCreditGap(form, info) ?? partIOnlyGap(form, info);
  if (gap !== undefined) return unsupported(`Line 14's worksheet subtracts ${gap}`);
  const child = childCredit(form, info);
  if (typeof child === "object")
    return unsupported(`Line 14's worksheet subtracts ${child.reason}`);
  const tax = numberOrBlank(form["form-1040.line.18"]);
  if (tax === undefined || child === undefined) return undefined;
  const credits = sum(
    form["schedule-3.0.line.6l"],
    form["schedule-3.0.line.1"],
    form["schedule-3.0.line.2"],
    form["schedule-3.0.line.6d"],
    form["schedule-3.0.line.3"],
    form["schedule-3.0.line.4"],
    form[LINE_32],
    form["schedule-3.0.line.6m"],
    form["schedule-3.0.line.6f"],
    child,
    form["schedule-3.0.line.6g"],
    form["schedule-3.0.line.6c"],
    form["schedule-3.0.line.6h"],
  );
  return cleanEnergyLimit(tax, credits);
}
