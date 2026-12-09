/*
 * Line 2: "Check the box(es) that applies to the credit(s) you are now
 * claiming. You can check a box for each credit that was previously reduced
 * or disallowed" (irs-8862-inst-2025::sec::line-2::b01). A box is true when a
 * denial of that credit is stated and the return claims it, false when the
 * return does not claim it, and blank while the credit still waits. The
 * engine takes the form off the return when no box ends up checked
 * (filesOnlyWithAmountOn).
 */

import type { FormAccessor } from "../../defineForm.js";
import { numberOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  LINE_19_ID,
  LINE_8_ID,
  nonrefundableCreditGap,
  refundableCreditGap,
} from "../8863/credit.js";
import { eicOutcome } from "../schedule-eic/outcome.js";
import type { Form8862FilingInfo } from "./filingInfo.js";

type Lines = FormAccessor<object>;
type Box = boolean | Unsupported | undefined;

const files = (info: Form8862FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
const above0 = (value: number | undefined) => value !== undefined && value > 0;

/* The EIC claim: Form 1040 line 27a's outcome, a gap staying a gap. */
export function eicClaim(form: Lines, info: Form8862FilingInfo): Box {
  const outcome = eicOutcome(form, info);
  if (outcome.kind === "unsupported") return unsupported(outcome.reason);
  if (outcome.kind === "waiting") return undefined;
  return outcome.kind === "credit";
}

/* The EIC box: Form 1040 line 27a's outcome when EIC recertification is needed. */
export function eicBox(form: Lines, info: Form8862FilingInfo): Box {
  if (info.form8862?.eic.needed !== true) return false;
  return eicClaim(form, info);
}

const LINE_12 = "schedule-8812.0.line.12_credit_after_phaseout";
const LINE_14 = "schedule-8812.0.line.14_child_tax_credit_and_other_dependents";
const LINE_16B = "schedule-8812.1.line.16b_qualifying_children_times_1700";
const LINE_27 = "schedule-8812.1.line.27_additional_child_tax_credit";

/*
 * The CTC/ACTC/ODC claim: Schedule 8812 line 14 (Form 1040 line 19) or line 27
 * (line 28) above 0. Line 14 is checked before reading line 27 so a Part II-A
 * gap (such as line 18a self-employment) cannot mask a positive line 14 CTC
 * claim via gapsOnRead. A Form 2555 filer cannot claim ACTC
 * (irs-1040s8-face-2025::sec::face-part-i::b03), so line 14 of 0 settles the
 * claim as false. Otherwise Part II-A applies only "If the amount on line 12 is
 * more than line 14", and line 16b of 0 stops it
 * (irs-1040s8-inst-2025::sec::part-ii-a-additional-child-tax-credit::b01).
 */
export function ctcClaim(form: Lines, info: Form8862FilingInfo): Box {
  if (!files(info, "schedule-8812")) return false;
  const line14 = numberOrBlank(form[LINE_14]);
  if (above0(line14)) return true;
  if (line14 === undefined) return undefined;
  if (files(info, "form-2555")) return false;
  const line27 = numberOrBlank(form[LINE_27]);
  if (above0(line27)) return true;
  if (line27 !== undefined) return false;
  const line12 = numberOrBlank(form[LINE_12]);
  if (line12 !== undefined && line12 <= line14) return false;
  return numberOrBlank(form[LINE_16B]) === 0 ? false : undefined;
}

/* The CTC/ACTC/ODC box: Schedule 8812 claim when CTC recertification is needed. */
export function ctcBox(form: Lines, info: Form8862FilingInfo): Box {
  if (info.form8862?.ctcNeeded !== true) return false;
  return ctcClaim(form, info);
}

const LINE_4_AOTC = "form-8863.0.line.4_limit_minus_agi";
const LINE_7 = "form-8863.0.line.7_tentative_american_opportunity_credit";

/*
 * The AOTC claim: claimed when Form 8863 line 8 (refundable AOTC) is above 0,
 * or when tentative AOTC (line 7) is above 0 and line 19 (nonrefundable
 * education credits) is above 0. Line 4 of 0 stops Part I at the MAGI limit.
 * A gap in Part I or the Credit Limit Worksheet stays a gap.
 */
export function aotcClaim(form: Lines, info: Form8862FilingInfo): Box {
  if (!files(info, "form-8863")) return false;
  if (info.form8863?.americanOpportunity === false) return false;
  if (above0(numberOrBlank(form[LINE_8_ID]))) return true;
  if (numberOrBlank(form[LINE_4_AOTC]) === 0) return false;
  const line7 = numberOrBlank(form[LINE_7]);
  if (line7 === undefined) return refundableCreditGap(form, info);
  if (line7 <= 0) return false;
  const line19 = numberOrBlank(form[LINE_19_ID]);
  if (line19 === undefined) return nonrefundableCreditGap(form, info);
  return line19 > 0;
}

/* The AOTC box: Form 8863 AOTC claim when AOTC recertification is needed. */
export function aotcBox(form: Lines, info: Form8862FilingInfo): Box {
  if (info.form8862?.aotcNeeded !== true) return false;
  return aotcClaim(form, info);
}
