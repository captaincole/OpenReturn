/*
 * Part I's boxes: "Please check the appropriate box for the credit(s) and/or
 * HOH filing status claimed on the return"
 * (irs-8867-face-2025::sec::face-part-i::b01). Each box reads the return as it
 * figures the benefit: true when the return claims it, false when it does
 * not, blank while the benefit still waits, and the benefit's gap when the
 * engine cannot figure it. The engine takes the form off the return when no
 * box ends up checked (filesOnlyWithAmountOn). Line 7a reads whether Form 8862
 * stays on the return, by its own line 2 boxes.
 */

import type { FormAccessor } from "../../defineForm.js";
import { numberOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { aotcBox, ctcBox, eicBox } from "../8862/claims.js";
import { refundableCreditGap } from "../8863/credit.js";
import { schedule8812Line18aGap } from "../schedule-8812/earnedIncomeGap.js";
import { eicOutcome } from "../schedule-eic/outcome.js";
import type { Form8867FilingInfo } from "./filingInfo.js";
import type { Claim, Claims } from "./lines.js";

type Lines = FormAccessor<object>;

const files = (info: Form8867FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
const above0 = (value: number | undefined) => value !== undefined && value > 0;

/* The EIC box: Form 1040 line 27a's outcome, a gap staying a gap. */
export function eicClaim(form: Lines, info: Form8867FilingInfo): Claim {
  const outcome = eicOutcome(form, info);
  if (outcome.kind === "unsupported") return unsupported(outcome.reason);
  if (outcome.kind === "waiting") return undefined;
  return outcome.kind === "credit";
}

const LINE_12 = "schedule-8812.0.line.12_credit_after_phaseout";
const LINE_14 = "schedule-8812.0.line.14_child_tax_credit_and_other_dependents";
const LINE_16B = "schedule-8812.1.line.16b_qualifying_children_times_1700";
const LINE_27 = "schedule-8812.1.line.27_additional_child_tax_credit";

/*
 * The CTC/ACTC/ODC box: Schedule 8812 line 14 (Form 1040 line 19) or line 27
 * (line 28) above 0. Part II-A applies only "If the amount on line 12 is more
 * than line 14", and line 16b of 0 stops it, so with line 14 at 0 a closed
 * Part II leaves the box unchecked
 * (irs-1040s8-inst-2025::sec::part-ii-a-additional-child-tax-credit::b01).
 * The same test as Form 8862's box, without its denial. While line 27 is
 * blank for line 18a's gap (a self-employed filer), the box is that gap.
 */
export function ctcClaim(form: Lines, info: Form8867FilingInfo): Claim {
  if (!files(info, "schedule-8812")) return false;
  const line14 = numberOrBlank(form[LINE_14]);
  const line27 = numberOrBlank(form[LINE_27]);
  if (above0(line14) || above0(line27)) return true;
  if (line14 === undefined) return undefined;
  if (line27 !== undefined) return false;
  const line12 = numberOrBlank(form[LINE_12]);
  if (line12 !== undefined && line12 <= line14) return false;
  if (numberOrBlank(form[LINE_16B]) === 0) return false;
  const line18aGap = schedule8812Line18aGap(form, info);
  return line18aGap === undefined ? undefined : unsupported(line18aGap);
}

const LINE_7 = "form-8863.0.line.7_tentative_american_opportunity_credit";

/* The AOTC box: Form 8863 line 7, the credit after the phase-out, above 0; a gap in Part I stays a gap. */
export function aotcClaim(form: Lines, info: Form8867FilingInfo): Claim {
  if (!files(info, "form-8863")) return false;
  if (info.form8863?.americanOpportunity === false) return false;
  const line7 = numberOrBlank(form[LINE_7]);
  if (line7 !== undefined) return line7 > 0;
  return refundableCreditGap(form, info);
}

/* The HOH box: the return's filing status; blank while it is not decided. */
export const hohClaim = (info: Form8867FilingInfo): Claim =>
  info.filingStatus === undefined ? undefined : info.filingStatus === "head_of_household";

const CLAIM_OF: Record<keyof Claims, (form: Lines, info: Form8867FilingInfo) => Claim> = {
  eic: eicClaim,
  ctc: ctcClaim,
  aotc: aotcClaim,
  hoh: (_form, info) => hohClaim(info),
};

/* One benefit's box. */
export const claimOf = (which: keyof Claims, form: Lines, info: Form8867FilingInfo): Claim =>
  CLAIM_OF[which](form, info);

/* All four boxes. */
export const claimsOf = (form: Lines, info: Form8867FilingInfo): Claims => ({
  eic: eicClaim(form, info),
  ctc: ctcClaim(form, info),
  aotc: aotcClaim(form, info),
  hoh: hohClaim(info),
});

/*
 * Form 8862 is attached when it files and a line 2 box is checked: the same
 * test that keeps it on the return (its filesOnlyWithAmountOn). A box that
 * waits keeps the answer open; a box's gap is this line's gap.
 */
export function form8862Attached(form: Lines, info: Form8867FilingInfo): Claim {
  if (!files(info, "form-8862")) return false;
  const boxes = [eicBox(form, info), ctcBox(form, info), aotcBox(form, info)];
  if (boxes.includes(true)) return true;
  const gap = boxes.find((box) => typeof box === "object" && box !== null);
  if (gap !== undefined) return gap;
  return boxes.includes(undefined) ? undefined : false;
}
