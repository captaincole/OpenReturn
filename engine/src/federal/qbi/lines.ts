import { valueOrGap } from "../../defineForm.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { isUnsupported, type LineAmount } from "../../lineAmount.js";
import { atLeast, numberOrBlank, sum } from "../../money.js";
import { healthDeductionOfBusiness } from "../7206/results.js";
import { tipsDeductedForBusiness } from "../schedule-1-a/results.js";
import type { PropertyColumn } from "../schedule-e/filingInfo.js";
import { line21OfProperty } from "../schedule-e/lines.js";
import { line22OfProperty, type PropertyLossInfo } from "../schedule-e/totals.js";
import { filersOf, lineOfPerson } from "../schedule-se/copies.js";
import {
  QBI_RANGE_JOINT_2025,
  QBI_RANGE_OTHER_2025,
  QBI_THRESHOLD_JOINT_2025,
  QBI_THRESHOLD_OTHER_2025,
} from "./core.js";
import { isFarmRental } from "./farmRentals.js";
import type { QbiBusiness, QbiFilingInfo } from "./filingInfo.js";

export interface QbiLimits {
  threshold: number;
  range: number;
}

/*
 * 2025 QBI threshold and phase-in range (8995-A lines 21 and 23). The range ends at
 * threshold + range: $247,300, or $494,600 if married filing jointly
 * (irs-8995a-inst-2025::sec::schedule-a-form-8995-a-specified-service::b01).
 */
export const QBI_LIMITS: Record<string, QbiLimits> = {
  single: { threshold: QBI_THRESHOLD_OTHER_2025, range: QBI_RANGE_OTHER_2025 },
  married_filing_separately: { threshold: QBI_THRESHOLD_OTHER_2025, range: QBI_RANGE_OTHER_2025 },
  head_of_household: { threshold: QBI_THRESHOLD_OTHER_2025, range: QBI_RANGE_OTHER_2025 },
  qualifying_surviving_spouse: { threshold: QBI_THRESHOLD_OTHER_2025, range: QBI_RANGE_OTHER_2025 },
  married_filing_jointly: { threshold: QBI_THRESHOLD_JOINT_2025, range: QBI_RANGE_JOINT_2025 },
};

/*
 * Line 34 net capital gain: the smaller of Schedule D lines 15 and 16, if
 * both are gains. Without Schedule D, 1040 line 7a.
 */
export function netCapitalGain(
  scheduleDLine15: number | undefined,
  scheduleDLine16: number | undefined,
  form1040Line7a: number | undefined,
): number {
  if (scheduleDLine16 === undefined) return atLeast(0, form1040Line7a);
  if (scheduleDLine15 === undefined) return 0;
  return atLeast(0, Math.min(scheduleDLine15, scheduleDLine16));
}

/*
 * Form 8995 line 12 (irs-8995-inst-2025::sec::line-12::b01) and Form 8995-A
 * line 34: 1040 line 3a plus the net capital gain.
 */
export function qualifiedDividendsPlusNetCapitalGain(form: Record<string, unknown>): number {
  const gain = netCapitalGain(
    numberOrBlank(form["schedule-d.0.line.15_net_long_term_gain_loss"]),
    numberOrBlank(form["schedule-d.1.line.16_combined_gain_loss"]),
    numberOrBlank(form["form-1040.line.7a"]),
  );
  return sum(form["form-1040.line.3a"], gain);
}

/* A Form 1040 line as an amount: its number, its gap, or blank. */
function form1040Amount(form: Record<string, unknown>, line: string): LineAmount {
  const value = valueOrGap(form, `form-1040.line.${line}`);
  return isUnsupported(value) ? value : numberOrBlank(value);
}

/*
 * Form 8995 line 11 and Form 8995-A lines 20 and 33: 1040 line 11a minus lines
 * 12e and 13b (irs-8995a-inst-2025::sec::specific-instructions::b01,
 * irs-8995-inst-2025::sec::line-11::b01). It waits for 12e, and for 13b while
 * Schedule 1-A must be filed, as 1040 line 14 does (awaitsSchedule1A); a blank
 * is not a zero. A gap on any of the three is the result's gap: the threshold
 * tests read this amount, so a gap is never taken as 0.
 */
export function taxableIncomeBeforeQbiAmount(
  form: Record<string, unknown>,
  info: BaseFilingInfo,
): LineAmount {
  const line11a = form1040Amount(form, "11a");
  const line12e = form1040Amount(form, "12e");
  const stated13b = form1040Amount(form, "13b");
  const schedule1AFiles = info.mustFile?.["schedule-1-a"]?.value === true;
  const line13b = stated13b === undefined && !schedule1AFiles ? 0 : stated13b;
  const gap = [line11a, line12e, line13b].find(isUnsupported);
  if (gap !== undefined) return gap;
  const known = [line11a, line12e, line13b].every((amount) => typeof amount === "number");
  if (!known) return undefined;
  return sum(line11a, -sum(line12e), -sum(line13b));
}

/* The amount as a number, for the threshold tests; undefined while it waits or is a gap. */
export function taxableIncomeBeforeQbi(
  form: Record<string, unknown>,
  info: BaseFilingInfo,
): number | undefined {
  const amount = taxableIncomeBeforeQbiAmount(form, info);
  return typeof amount === "number" ? amount : undefined;
}

type QbiInfo = Pick<
  QbiFilingInfo,
  | "qbiScheduleSEFiled"
  | "taxpayerSSN"
  | "spouseSSN"
  | "rentalProperties"
  | "mustFile"
  | "form7206Plans"
  | "form7206Line5"
  | "form2555Filers"
  | "schedule1A"
  | "scheduleSEPeople"
>;

/*
 * The deductible part of SE tax attributable to the business (QBI,
 * irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15): its part of
 * line 13 of its owner's Schedule SE, in proportion to gross income
 * (cfr-26-2025::sec::s1.199a-3::b-1-vi; schedule-se/activityShares.ts). 0
 * when the owner files no Schedule SE; undefined while the part or line 13 waits.
 */
function selfEmploymentDeduction(
  form: Record<string, unknown>,
  info: QbiInfo,
  business: QbiBusiness,
): number | undefined {
  // MANUAL EDIT: a rental has no SE tax.
  if (business.kind === "rental") return 0;
  if (info.qbiScheduleSEFiled === false) return 0;
  if (info.qbiScheduleSEFiled !== true) return undefined;
  const filers = filersOf(info);
  const ownerFiles =
    filers.length === 0
      ? business.owner === "taxpayer"
      : filers.some((person) => person.owner === business.owner);
  if (!ownerFiles || business.selfEmploymentShare === 0) return 0;
  if (business.selfEmploymentShare === undefined) return undefined;
  const line13 = lineOfPerson(form, info, business.owner, "0.line.13");
  return typeof line13 === "number" ? line13 * business.selfEmploymentShare : undefined;
}

/*
 * One business's QBI, for Form 8995 line 1(c) and Form 8995-A line 2: Schedule C
 * line 31 plus Form 4797's ordinary gain or loss on its property (qbi/form4797.ts),
 * less the deductible part of SE tax, the self-employed plan deduction
 * (Schedule 1 line 16) attributed to it (qbi/resolveInfo.ts), and the
 * self-employed health insurance deduction of its plans (Form 7206 line 14,
 * irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15), and its
 * qualified tips that Schedule 1-A line 13 deducts: "Do not include in QBI
 * amounts that were deducted under IRC 224 for qualified tips"
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b02; the share:
 * schedule-1-a/results.ts). Unrounded; undefined while it waits or when qbiGap
 * says why it is a gap.
 */
export function businessQbi(
  form: Record<string, unknown>,
  info: QbiInfo,
  business: QbiBusiness,
): number | undefined {
  if (business.netProfit === undefined || business.qbiGap || business.form4797Waits) {
    return undefined;
  }
  const deduction = selfEmploymentDeduction(form, info, business);
  const healthInsurance = healthDeductionOfBusiness(business.factKey, form, info);
  const deductedTips = tipsDeductedForBusiness(business.factKey, form, info);
  if (deduction === undefined || healthInsurance === undefined || deductedTips === undefined) {
    return undefined;
  }
  return (
    business.netProfit +
    (business.form4797Ordinary ?? 0) -
    deduction -
    (business.retirementPlanDeduction ?? 0) -
    healthInsurance -
    deductedTips
  );
}

/* The first business whose QBI is a gap: its reason, for the lines that add QBI. */
export function qbiGapOf(businesses: readonly QbiBusiness[] | undefined): string | undefined {
  return businesses?.find((business) => business.qbiGap !== undefined)?.qbiGap;
}

// The business's TIN: the EIN, else the owner's SSN (Form 8995 line 1(b), Form 8995-A line 1(d)).
export function businessTin(info: QbiInfo, business: QbiBusiness): string | undefined {
  return business.ein ?? (business.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN);
}

/*
 * A rental's QBI is its income or loss allowed this year (Schedule E line 21,
 * else line 22's allowed loss); a loss Form 8582 suspends is not QBI
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b16). A blank line 22
 * means not yet computed; a passive royalty's allowed loss is on no Schedule E
 * line, so it waits.
 */
export function rentalQbi(
  form: Record<string, unknown>,
  info: Pick<QbiFilingInfo, "rentalProperties"> & PropertyLossInfo,
  identifier: PropertyColumn | string,
): number | undefined {
  const rental =
    info.rentalProperties?.find((property) => property.factKey === identifier) ??
    info.rentalProperties?.find(
      (property) => (property.copyIndex ?? 0) === 0 && property.column === identifier,
    );
  if (!rental) return undefined;
  const read = (fieldId: string) => form[fieldId];
  const line21 = line21OfProperty(read, rental);
  if (line21 === undefined) return undefined;
  if ((rental.value.priorYearUnallowedLoss ?? 0) > 0) {
    /*
     * When Form 8582 allows $0 on a passive loss, neither current-year nor prior-year
     * loss enters taxable income, so QBI is unambiguously $0 (IRC 199A(c)(3)(A)(ii),
     * Treas. Reg. 1.199A-3(b)(1)(iv)). Otherwise an allowed prior-year loss needs the
     * QBI Loss Tracking Worksheet (not modeled).
     */
    if (rental.passive === true && line21 < 0 && rental.value.propertyType !== "royalties") {
      const allowedLoss = line22OfProperty(read, info, rental);
      if (allowedLoss === 0) return 0;
    }
    return undefined;
  }
  if (line21 >= 0) return line21;
  if (rental.value.propertyType === "royalties") {
    return rental.passive === false ? line21 : undefined;
  }
  const allowedLoss = line22OfProperty(read, info, rental);
  return allowedLoss === undefined ? undefined : 0 - allowedLoss;
}

/*
 * One trade or business's QBI, unrounded: a Schedule C business's (businessQbi),
 * a QBI rental's (rentalQbi, plus Form 4797's ordinary gain or loss on its
 * property), a farm rental's (its Form 4835 line 32 or 34c), or a K-1's statement
 * amount less the deductions the owner takes on Schedule 1 (lines 16 and 17):
 * the statement gives the QBI, and an S corporation's income bears no SE tax
 * (irs-1120sk1-inst-2025::sec::general-instructions::b01). Undefined while it waits.
 * Before Form 461: qbiOf (excessBusinessLoss.ts) takes off a loss it holds back.
 */
export function qbiBeforeExcessBusinessLoss(
  form: Record<string, unknown>,
  info: QbiInfo,
  business: QbiBusiness,
): number | undefined {
  if (business.qbiGap) return undefined;
  if (business.kind === "business") return businessQbi(form, info, business);
  if (business.kind === "passThrough") {
    // DECISION qbi-2 (healthInsurance.ts): a shareholder's deduction comes off the statement's QBI.
    const healthInsurance = healthDeductionOfBusiness(business.factKey, form, info);
    return business.statementQbi === undefined || healthInsurance === undefined
      ? undefined
      : business.statementQbi - (business.retirementPlanDeduction ?? 0) - healthInsurance;
  }
  if (business.form4797Waits) return undefined;
  if (isFarmRental(business)) return business.farmRentalQbi;
  if (business.scheduleEColumn === undefined) return undefined;
  const rental = rentalQbi(form, info, business.factKey || business.scheduleEColumn);
  return rental === undefined ? undefined : rental + (business.form4797Ordinary ?? 0);
}
