/*
 * Part I Section A's reads: Form 540 lines 17 and 18, and the return's amounts
 * sorted into business and nonbusiness (ca-3805v-inst-2025::sec::general-information::b09,
 * ::section-a-california-residents::b01, ::b02). Each Schedule CA (540) line
 * counts in California amounts, column A less column B plus column C.
 */

import { scheduleALine16FromForm4684, sectionBSendsOf } from "../../../federal/4684/receivers.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { isUnsupportedResult } from "../3801/context.js";
import { LINE_29_FEDERAL_AGI_THRESHOLD } from "../schedule-ca/itemizedWorksheet.js";
import { SECTION_1231_ROW } from "../schedule-d-ca/lines.js";
import {
  CA_AGI,
  caAmount,
  carryoverDeductions,
  deductionOf,
  itemizes,
  type Info,
  type Read,
} from "./figures.js";
import type { Form3805VFigures } from "./filingInfo.js";
import { sectionA, type Amount, type SectionAInputs, type SectionALines } from "./lines.js";

/*
 * Line 9: "income that is not related to a trade or business (such as
 * dividends, pensions, annuities, income from an endowment, or interest earned
 * on investments)". Schedule CA lines 2 (interest), 3 (dividends), 4 (IRA
 * distributions), 5 (pensions and annuities), 6 (social security), Section B
 * line 1 (taxable refunds), line 2a (alimony received) and line 8b (gambling).
 * Unemployment compensation is business income (federal Form 172). QUESTIONS.md.
 */
const NONBUSINESS_INCOME_LINES = [
  "0.line.2b",
  "0.line.3b",
  "0.line.4b",
  "0.line.5b",
  "0.line.6b",
  "0.line.b1",
  "0.line.b2a",
  "1.line.b8b",
] as const;

/*
 * Line 8 adjustments: deductions "not related to a trade or business and ...
 * not related to your employment (such as ... alimony, ... and your
 * contributions to individual retirement plans)". Schedule CA lines 13 (HSA),
 * 16 (self-employed retirement plans), 18 (penalty on early withdrawal of
 * savings), 19a (alimony paid), 20 (IRA), 21 (student loan interest) and 23
 * (Archer MSA). Lines 11, 12, 14, 15 and 17 are business. QUESTIONS.md.
 */
const NONBUSINESS_ADJUSTMENT_LINES = [
  "2.line.c13",
  "2.line.c16",
  "2.line.c18",
  "2.line.c19a",
  "2.line.c20",
  "2.line.c21",
  "2.line.c23",
] as const;

/* Schedule E royalties, estate/trust income, and REMIC income: FTB 3805V line 9 does not sort them. */
const UNSORTED_SCHEDULE_E = [
  "schedule-e.0.line.23b_total_royalties",
  "schedule-e.1.line.37_total_estate_trust_income",
  "schedule-e.1.line.39_remic_income_combined",
] as const;

export const DISASTER_2025_GAP =
  "The return includes a casualty or theft loss: the part that is a 2025 declared disaster loss (line 3b), its disaster code and Part III line 3 are not modeled, and the instructions do not settle the line 3 balance (QUESTIONS.md).";
const OTHER_INCOME_GAP =
  "Schedule CA line 9a holds other income (lines 8c to 8z, besides the excess business loss adjustment) that the instructions do not sort into business and nonbusiness income.";
export const SCHEDULE_E_NONBUSINESS_GAP =
  "Schedule E holds royalties, estate, trust or REMIC income, or a non-trade-or-business rental that FTB 3805V line 9 does not sort into business and nonbusiness income.";
const OTHER_ADJUSTMENTS_GAP =
  "Schedule CA line 25 holds other adjustments (lines 24a to 24z) that the instructions do not sort into business and nonbusiness deductions.";
const UNCOPIED_ADJUSTMENTS_GAP =
  "Schedule 1 line 26 holds an adjustment that Schedule CA Section C does not copy, so line 8 cannot sort it.";
const EMPLOYEE_EXPENSES_GAP =
  "The itemized deductions include unreimbursed employee expenses (Schedule CA line 19), which are business deductions under the 2% floor with the nonbusiness ones; the instructions do not split the floor.";
export const LINE_16_CASUALTY_GAP =
  "The itemized deductions include an income-producing casualty or theft loss on Schedule CA line 16 alongside a Schedule CA line 16 adjustment or the line 29 high-AGI itemized deduction limitation, so the California casualty amount cannot be isolated from line 8.";
export const CAPITAL_LIST_GAP =
  "The California capital gain or loss on Schedule CA line 7a is not the total of the sales, distributions and carryover the engine lists for Schedule D (540) (a K-1 capital amount, for one), so lines 4, 5, 13, 14, 18 and 19 cannot be sorted.";
export const CAPITAL_CARRYOVER_SPLIT_GAP =
  "Schedule D (540) line 6 holds a prior-year capital loss carryover without a stated California business/nonbusiness split (26 CFR § 1.172-3(b)), so lines 4 and 13 cannot be sorted.";
export const CARRYOVER_PART_GAP =
  "The stated business part of the capital loss carryover is more than the carryover on Schedule D (540) line 6.";
export const CAPITAL_NETTED_GAP =
  "The stated business capital gain or loss is more than the Schedule D (540) lines on its side hold, so lines 4, 5, 13 and 14 cannot be sorted.";

type CapitalInputs = Pick<
  SectionAInputs,
  | "nonbusinessCapitalLosses"
  | "nonbusinessCapitalGains"
  | "businessCapitalLosses"
  | "businessCapitalGains"
  | "scheduleDLoss"
  | "capitalLossDeduction"
>;

const everyCapitalLine = (value: Amount): CapitalInputs => ({
  nonbusinessCapitalLosses: value,
  nonbusinessCapitalGains: value,
  businessCapitalLosses: value,
  businessCapitalGains: value,
  scheduleDLoss: value,
  capitalLossDeduction: value,
});

/*
 * Lines 4, 5, 13, 14, 18 and 19 from Schedule D (540). Sales of stock and other
 * investments and capital gain distributions are nonbusiness
 * (::general-information::b09); the Schedule D-1 row (net section 1231 gain)
 * and any stated business capital gain or loss move to lines 13 and 14. Prior-
 * year capital loss carryovers (line 6) require a business/nonbusiness split
 * under 26 CFR § 1.172-3(b) and guard when none is stated. Undefined while the
 * schedule waits.
 */
function capitalInputs(form: Read, figures: Form3805VFigures): CapitalInputs | undefined {
  const { capital } = figures;
  if (capital.gap) return everyCapitalLine(unsupported(capital.gap));
  if (figures.businessCapitalGap) return everyCapitalLine(unsupported(figures.businessCapitalGap));
  if (capital.line8 === undefined || capital.line11 === undefined) return undefined;
  if (capital.line11 !== caAmount(form, "0.line.7a"))
    return everyCapitalLine(unsupported(CAPITAL_LIST_GAP));
  const carryover = sum(capital.line6);
  const carriedBusiness = carryover > 0 ? figures.businessCapitalLossCarryover : 0;
  if (carriedBusiness === undefined) {
    return everyCapitalLine(unsupported(CAPITAL_CARRYOVER_SPLIT_GAP));
  }
  if (carriedBusiness > carryover) return everyCapitalLine(unsupported(CARRYOVER_PART_GAP));
  const section1231Gain = sum(
    ...capital.line1.filter((row) => row.description === SECTION_1231_ROW).map((row) => row.gain),
  );
  const nonSection1231Gains = sum(capital.line4) - section1231Gain;
  const currentLosses = sum(capital.line5);
  const businessNet = roundDollars(figures.businessCapitalNet ?? 0);
  const businessGain = atLeast(0, businessNet);
  const businessLossFromSales = atLeast(0, -businessNet);
  if (businessGain > nonSection1231Gains || businessLossFromSales > currentLosses) {
    return everyCapitalLine(unsupported(CAPITAL_NETTED_GAP));
  }
  const businessCapitalLosses = businessLossFromSales + roundDollars(carriedBusiness);
  return {
    nonbusinessCapitalLosses: sum(capital.line7) - businessCapitalLosses,
    nonbusinessCapitalGains: nonSection1231Gains - businessGain,
    businessCapitalLosses,
    businessCapitalGains: section1231Gain + businessGain,
    scheduleDLoss: capital.line8 < 0 ? -capital.line8 : 0,
    capitalLossDeduction: sum(capital.line9),
  };
}

/*
 * IRC § 165(c)(2) income-producing casualty/theft losses on Schedule A/CA line
 * 16 (Form 4684 lines 32 and 38b, Form 4797 line 18a): treated as business
 * deductions under IRC § 172(d)(4)(C) and excluded from line 8. Guards when
 * Schedule CA line 16 has California adjustments or line 29's high-AGI
 * limitation reduced itemized deductions so the California casualty amount
 * cannot be isolated.
 */
function incomeProducingCasualtyLine16(form: Read, info: Info): Amount | undefined {
  const line18a = numberOrBlank(form["form-4797.0.line.18a_loss_form_4684_income_producing"]);
  const sent = scheduleALine16FromForm4684(info, line18a);
  if (sent.waits) return undefined;
  const amount = roundDollars(sum(sent.form4684, sent.form4797));
  if (amount <= 0) return 0;
  if (
    sum(
      form["schedule-ca.5.page2.other_deductions_16_subtractions"],
      form["schedule-ca.5.page2.other_deductions_16_additions"],
    ) !== 0
  ) {
    return unsupported(LINE_16_CASUALTY_GAP);
  }
  const line28 = numberOrBlank(form["schedule-ca.5.page2.total_itemized_28"]);
  const line29 = numberOrBlank(form["schedule-ca.5.page2.total_itemized_29"]);
  const federalAgi = numberOrBlank(form["form-1040.line.11b"]);
  const status = info.filingStatus;
  const limitedByLine29 =
    (line28 !== undefined && line29 !== undefined && line29 < line28) ||
    (line28 === undefined &&
      status !== undefined &&
      federalAgi !== undefined &&
      federalAgi > LINE_29_FEDERAL_AGI_THRESHOLD[status]);
  if (limitedByLine29) return unsupported(LINE_16_CASUALTY_GAP);
  return amount;
}

/*
 * Line 8: Form 540 line 18 (the standard deduction, or the itemized deductions
 * less casualty/theft losses on Schedule CA line 15 and income-producing
 * casualty/theft losses on line 16: "A casualty loss is considered a 'business
 * expense'"), plus the nonbusiness adjustments.
 */
export function nonbusinessDeductions(
  form: Read,
  info: Info,
  deduction: number,
): Amount | undefined {
  const itemizing = itemizes(form, deduction);
  if (itemizing && sum(form["schedule-ca.5.page2.job_expenses_19"]) > 0)
    return unsupported(EMPLOYEE_EXPENSES_GAP);
  const federalAdjustments = sum(form["schedule-1.1.line.26"]);
  if (federalAdjustments !== 0 && typeof form["schedule-ca.3.line.c26_federal"] !== "number")
    return unsupported(UNCOPIED_ADJUSTMENTS_GAP);
  if (caAmount(form, "3.line.c25") !== 0) return unsupported(OTHER_ADJUSTMENTS_GAP);
  const casualty15 = itemizing ? caAmount(form, "5.page2.casualty_15") : 0;
  const casualty16 = itemizing ? incomeProducingCasualtyLine16(form, info) : 0;
  if (casualty16 === undefined || isUnsupportedResult(casualty16)) return casualty16;
  return (
    deduction -
    casualty15 -
    casualty16 +
    sum(...NONBUSINESS_ADJUSTMENT_LINES.map((line) => caAmount(form, line)))
  );
}

/* Line 9; the gap when line 9a or Schedule E holds income the instructions do not sort. */
function nonbusinessIncome(form: Read, info: Info): Amount {
  const other =
    caAmount(form, "2.line.b9a") - caAmount(form, "1.line.b8b") - caAmount(form, "1.line.b8p");
  if (other !== 0) return unsupported(OTHER_INCOME_GAP);
  const unsortedScheduleE =
    UNSORTED_SCHEDULE_E.some((id) => sum(form[id]) !== 0) ||
    (info.rentalProperties ?? []).some((property) =>
      property.value.propertyType === "royalties"
        ? property.value.royaltyActivity === "portfolio"
        : property.value.tradeOrBusiness === false,
    ) ||
    info.form3805v?.hasNonbusinessK1Rental === true;
  if (unsortedScheduleE) return unsupported(SCHEDULE_E_NONBUSINESS_GAP);
  return sum(...NONBUSINESS_INCOME_LINES.map((line) => caAmount(form, line)));
}

/*
 * Line 3b: none, or the gap when the return holds a deductible casualty or
 * theft loss (personal casualty on Schedule CA line 15, Form 4684 Section B
 * business loss, or itemized income-producing casualty loss on Form 4684
 * lines 32/38b or Form 4797 line 18a). With line 3a (Form 540 line 17 less
 * line 18) at 0 or more, line 3b is not figured: "If positive, enter 0 here
 * and on line 25. Do not complete the rest of Section A"
 * (ca-3805v-face-2025::sec::face-part-i::b01), and income absorbed the loss,
 * so Part III line 3 has nothing to carry.
 */
export function disasterLossOf(
  form: Read,
  info: Info,
  agi: number,
  deduction: number,
): Amount | undefined {
  if (agi - deduction >= 0) return 0;
  const itemizing = itemizes(form, deduction);
  if (itemizing && caAmount(form, "5.page2.casualty_15") > 0) {
    return unsupported(DISASTER_2025_GAP);
  }
  const sectionB = sectionBSendsOf(info);
  if (sectionB !== undefined) {
    if (sectionB.gap) return unsupported(`Form 4684 Section B: ${sectionB.gap}`);
    if (sectionB.waits) return undefined;
    if ((sectionB.ordinary ?? 0) < 0) return unsupported(DISASTER_2025_GAP);
    if (itemizing && (sectionB.incomeProducingLoss ?? 0) > 0) {
      return unsupported(DISASTER_2025_GAP);
    }
  }
  if (itemizing && sum(form["form-4797.0.line.18a_loss_form_4684_income_producing"]) > 0) {
    return unsupported(DISASTER_2025_GAP);
  }
  return 0;
}

/*
 * DECISION (2026-11-25, by the author): line 23 adds back the NOL and disaster
 * loss carryover deductions taken in 2025 (Schedule CA lines 9b1 and 9b2, the
 * column (f) totals of Part III line 2), not the whole carryover.
 * Text A, the line instruction: "Enter the amount of your prior year NOL and
 * disaster loss carryover from your 2024 form FTB 3805V, Part III, line 5 and
 * line 6" (ca-3805v-inst-2025::sec::section-a-california-residents::b02).
 * Text B, the form's arithmetic: line 1 is Form 540 line 17, which the
 * deductions taken reduce, and "The California NOL is generally figured the
 * same way as the federal NOL" (::b-nols::b01), whose line for these losses is
 * the NOL deduction from other years (federal Form 172 Part I line 23).
 * Adding back the whole carryover would cancel a 2025 NOL by a carryover that
 * 2025 did not use; the line restores what line 1 subtracted, so Text B.
 *
 * Section A, for a Form 540 return (blank on Form 540NR: "Nonresidents and
 * Part-Year Residents Only, go to Section B"). Undefined when the form does not
 * file or while a line waits.
 */
export function sectionALinesOf(form: Read, info: Info): SectionALines | Unsupported | undefined {
  const figures = info.form3805v;
  if (figures === undefined || figures.gap) return undefined;
  const agi = form[CA_AGI];
  const deduction = deductionOf(form, info);
  if (deduction === undefined || isUnsupportedResult(deduction)) return deduction;
  const carryovers = carryoverDeductions(form, info);
  if (typeof agi !== "number" || carryovers === undefined) return undefined;
  const disasterLoss = disasterLossOf(form, info, agi, deduction);
  if (disasterLoss === undefined) return undefined;
  const capital = capitalInputs(form, figures);
  if (capital === undefined && agi < deduction) return undefined;
  const nonbizDeductions = nonbusinessDeductions(form, info, deduction);
  if (nonbizDeductions === undefined && agi < deduction) return undefined;
  return sectionA({
    agi,
    deduction,
    disasterLoss,
    ...(capital ?? everyCapitalLine(0)),
    nonbusinessDeductions: nonbizDeductions ?? 0,
    nonbusinessIncome: nonbusinessIncome(form, info),
    carryoverDeductions: isUnsupportedResult(carryovers)
      ? carryovers
      : carryovers.disasterUsed + carryovers.nolUsed,
  });
}
