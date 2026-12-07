/*
 * Schedule CA (540) Part II line 11 column B, and its total on line 14, for
 * a contribution to the College Access Tax Credit Fund: "If you deducted a
 * charitable contribution amount for the College Access Tax Credit Fund on
 * your federal Schedule A (Form 1040) and are claiming the College Access Tax
 * Credit on your Form 540, enter the amount used to calculate the College
 * Access Tax Credit on line 11, column B"
 * (ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01).
 * The other line 11 adjustment, California's 50%-of-AGI limit, is not
 * modeled: the line has a value only when that limit cannot change the
 * deduction. With no such contribution, both lines keep main's reasons.
 */

import type { BindingFn } from "../../../defineForm.js";
import { isGap } from "../../../federal/3800/cells.js";
import { numberOrBlank, sumOrBlank } from "../../../money.js";
import { assumedNone, unsupported, type Unsupported } from "../../../types.js";
import type { Form3503FilingInfo } from "../3503/filingInfo.js";
import { agTransportCharitableGap } from "../3547/deductionReduction.js";
import { files3592 } from "../3592/creditUsed.js";
import type { Form3592FilingInfo } from "../3592/filingInfo.js";
import { caContributionLimitCanBind, deductedContribution } from "../3592/lines.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { LINE_12_SUBTRACTIONS_GAP, naturalHeritageLine12Subtraction } from "./naturalHeritage.js";
import type { ScheduleCa } from "./types.js";

type Info = ScheduleCaFilingInfo & Form3592FilingInfo & Form3503FilingInfo;
type Bindings = Partial<{ [K in keyof ScheduleCa]: BindingFn<ScheduleCa, Info, K> }>;
type Form = Record<string, unknown>;

/* With no College Access contribution: main's reasons, word for word. */
const LINE_11_REASON =
  "Line 11 col B (the CA 50%-of-AGI contribution limit, College Access Tax Credit) needs the contribution limitation worksheet with CA percentages; not modeled.";
const LINE_14_REASON = "Line 14 col B totals lines 11–13 col B; every upstream row is unsupported.";

/*
 * DECISION (2026-11-28, by the author): line 11 column B takes the part of
 * the federal cash gifts that is the College Access contribution, as stated,
 * never more than Schedule A line 11; not the whole contribution when the
 * federal deduction was already cut by the credit.
 * - Schedule CA (540): "enter the amount used to calculate the College Access
 *   Tax Credit on line 11, column B"
 *   (ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01),
 *   the whole contribution the 50% credit is figured on.
 * - Publication 526: with a state tax credit above 15% of the payment, "the
 *   amount treated as a charitable contribution deduction is reduced by the
 *   amount of the state or local tax credit"
 *   (irs-pub-526-2025::sec::deductible-as::b04, ::b05), so federal Schedule A
 *   holds only half of a College Access contribution.
 * Column B is subtracted from the federal amount in column A, and California
 * allows no deduction for the contribution (R&TC 17053.87(c)(2), "A deduction
 * shall not be allowed under this part for amounts taken into account under
 * this section in calculating the credit", ca-rtc-2025::sec::s17053.87::c).
 * Subtracting the whole contribution would remove other gifts too, so the
 * engine subtracts what the federal amount holds of it: the form's arithmetic
 * wins. A $20,000 contribution with a $10,000 credit and $10,000 deducted
 * federally puts $10,000 in column B, not $20,000 (decision A152).
 */
function collegeAccessPart(form: Form, info: Info): number | Unsupported | undefined | null {
  const college = info.collegeAccess;
  if (!files3592(info) || college === undefined) return null;
  if (college.certificate === undefined && college.passThroughRows.length === 0) return null;
  const federalLine11 = numberOrBlank(form["5.page2.charity_11_federal"]);
  if (federalLine11 === undefined || federalLine11 <= 0) return null;
  const stated = college.federalCashGiftDeducted;
  if (stated === undefined) return undefined;
  const part = deductedContribution(stated, federalLine11);
  if (part <= 0) return null;
  const federalLine14 = numberOrBlank(form["5.page2.charity_14_federal"]);
  const federalAgi = numberOrBlank(form["form-1040.line.11b"]);
  if (federalLine14 === undefined || federalAgi === undefined) return undefined;
  if (caContributionLimitCanBind(federalLine14, part, federalAgi)) {
    return unsupported(LINE_11_REASON);
  }
  return part;
}

function line11Subtraction(form: Form, info: Info) {
  const agTransport = agTransportCharitableGap(info);
  if (agTransport !== undefined) return agTransport;
  const part = collegeAccessPart(form, info);
  // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
  return part === null ? assumedNone(LINE_11_REASON) : part;
}

/*
 * Line 14: "Add lines 11 through 13" (the form). Line 11 holds the College
 * Access part (or FTB 3547's blocking gap when own costs were deducted on
 * Schedule A) and line 12 the FTB 3503 property's deduction
 * (naturalHeritage.ts); line 13 column B stays unsupported and reads as
 * blank, as line 17 reads it. With neither, main's reason stays.
 */
function line14Subtraction(form: Form, info: Info) {
  const agTransport = agTransportCharitableGap(info);
  if (agTransport !== undefined) return agTransport;
  const part = collegeAccessPart(form, info);
  type HeritageForm = Parameters<typeof naturalHeritageLine12Subtraction>[0];
  const heritage = naturalHeritageLine12Subtraction(form as HeritageForm, info);
  const noHeritage = isGap(heritage) && heritage.reason === LINE_12_SUBTRACTIONS_GAP;
  if (part === null && noHeritage) {
    /*
     * MANUAL EDIT: a stated line 13 column B amount (partIIStated.ts) is the line's one figured row.
     * No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
     */
    return numberOrBlank(form["5.page2.charity_13_subtractions"]) ?? assumedNone(LINE_14_REASON);
  }
  if (isGap(part)) return unsupported(LINE_14_REASON);
  if (isGap(heritage) && !noHeritage) return heritage;
  if (part === undefined || heritage === undefined) return undefined;
  return sumOrBlank(
    part ?? undefined,
    noHeritage ? undefined : heritage,
    form["5.page2.charity_13_subtractions"],
  );
}

export const collegeAccessGiftBindings: Bindings = {
  "5.page2.charity_11_subtractions": line11Subtraction,
  "5.page2.charity_14_subtractions": line14Subtraction,
};
