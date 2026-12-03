/*
 * Schedule P (540)'s `filesWhenItsLines` (spec.ts; the mechanism is
 * filesWhenItsLines.ts at the engine's root). "Complete Schedule P (540) to
 * see if AMT applies to you. Attach it to Form 540 only if any one of the
 * following apply" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01):
 * - "You owe AMT": line 26 above 0. The tax is "the excess, if any, of ... The
 *   tentative minimum tax ... over ... The regular tax" (ca-rtc-2025::sec::s17062::a),
 *   so a return can owe it with no other reason to file.
 * - "You have credits that are reported in Part III, Section A1": line 5, the
 *   child and dependent care credit (code 232, FTB 3506, Section A1 in
 *   ::credit-table::b01). Line 4 (FTB 3507) and the Section A2 and C credits
 *   file the schedule from their facts (resolveInfo.ts), as do more than two
 *   credits (creditCount.ts).
 * - "The total of Part I, line 7 through line 13 is negative and you would be
 *   liable for AMT without taking those lines into account": line 21 refigured
 *   by the bindings with lines 7 to 13 at 0.
 * - "Part I, line 21, is more than Part II, line 22, and you have one or more
 *   adjustments on Part I, line 4 or line 7 through line 13l."
 * Line 25 reads Form 540 line 31, and line 1 of Part III line 35: filing the
 * schedule changes neither. A child's exemption that waits on an answer
 * (line 22) is read as the range it can take, so a return whose verdict does
 * not turn on the answer is not asked.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { LineLookup, LinesVerdict } from "../../../filesWhenItsLines.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import type { DerivationResult } from "../../../types.js";
import { exemptionFor, SCHEDULE_P_BINDINGS } from "./bindings.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import {
  amtNolDeduction,
  childExemption,
  exemptionAt,
  TENTATIVE_MINIMUM_TAX_RATE,
} from "./lines.js";
import { rdpLinesVerdict } from "./rdpWhoFiles.js";
import type { ScheduleP } from "./types.js";

const FORM_ID = "schedule-p";
const fullId = (fieldId: string): string =>
  fieldId.startsWith("form-") || fieldId.startsWith("schedule-")
    ? fieldId
    : `${FORM_ID}.${fieldId}`;

const LINE_5_CREDIT = "1.part3.5_child_dependent_care_credit_col_a";
const LINE_21 = "1.line.21_alternative_minimum_taxable_income";
const LINE_22 = "1.line.22_exemption_amount";
const LINE_25 = "1.line.25_regular_tax_before_credits";
const LINE_26 = "1.line.26_alternative_minimum_tax";
const LINES_7_TO_13: Array<keyof ScheduleP> = [
  "0.line.7_investment_interest_adjustment",
  "0.line.8_post_1986_depreciation",
  "0.line.9_adjusted_gain_loss",
  "0.line.10_iso_cqso",
  "0.line.11_passive_activities_adjustment",
  "0.line.12_estate_trust_beneficiaries",
  "0.line.13_other_adjustments_total",
];
const LINES_13A_TO_13L: Array<keyof ScheduleP> = [
  "0.line.13a_circulation_expenditures",
  "0.line.13b_depletion",
  "0.line.13c_installment_sales",
  "0.line.13d_intangible_drilling_costs",
  "0.line.13e_long_term_contracts",
  "0.line.13f_loss_limitations",
  "0.line.13g_mining_costs",
  "0.line.13h_patrons_adjustment",
  "0.line.13i_pollution_control_facilities",
  "0.line.13j_research_experimental",
  "0.line.13k_tax_shelter_farm_activities",
  "0.line.13l_related_adjustments",
];
/* "line 4 or line 7 through line 13l": line 13 is the total of 13a to 13l, so it is left out. */
const ADJUSTMENT_LINES: Array<keyof ScheduleP> = [
  "0.line.4_home_mortgage_interest",
  ...LINES_7_TO_13.filter((line) => line !== "0.line.13_other_adjustments_total"),
  ...LINES_13A_TO_13L,
];
/* The lines refigured, in order, for the third statement. */
const REFIGURED_TO_LINE_21: Array<keyof ScheduleP> = [
  "0.line.14_total_adjustments_preferences",
  "1.line.19_combine_lines_14_through_18",
  "1.line.20_amt_nol_deduction",
  LINE_21,
];

/* A line's amount; "gap" for an engine gap; undefined while it waits or is blank. */
type Amount = number | "gap" | undefined;

function amountOf(result: DerivationResult<unknown> | undefined): Amount {
  if (result === undefined) return undefined;
  if (result.ok) return numberOrBlank(result.value);
  return result.unsupported === true ? "gap" : undefined;
}

const bindingAmount = (value: unknown): Amount =>
  typeof value === "object" && value !== null ? "gap" : numberOrBlank(value);

/* The lines as the bindings read them (short or full ids), with some lines replaced. */
function viewOf(lines: LineLookup, replaced: Record<string, unknown>): FormAccessor<ScheduleP> {
  const view = new Proxy(
    {},
    {
      get(_target, key) {
        if (typeof key !== "string") return undefined;
        const fieldId = fullId(key);
        if (Object.hasOwn(replaced, fieldId)) return replaced[fieldId];
        const result = lines(fieldId);
        return result?.ok ? result.value : undefined;
      },
    },
  );
  return view as FormAccessor<ScheduleP>;
}

const lineAmount = (lines: LineLookup, fieldId: string): Amount => amountOf(lines(fullId(fieldId)));

/* "files" wins, then a gap, then a wait. */
export function firstOf(verdicts: LinesVerdict[]): LinesVerdict {
  const order: LinesVerdict[] = ["files", "gap", "waits"];
  return order.find((verdict) => verdicts.includes(verdict)) ?? "does_not_file";
}

/* Line 22 for an AMTI: one amount, or the smallest and largest while the child's answers wait. */
function exemptionRange(
  lines: LineLookup,
  info: SchedulePFilingInfo,
  amti: number,
): { low: number; high: number } | undefined {
  if (!info.filingStatus) return undefined;
  const exemption = exemptionFor(viewOf(lines, {}), info, amti, info.filingStatus);
  if (exemption !== undefined) return { low: exemption, high: exemption };
  if (info.childExemptionWaits !== true) return undefined;
  const high = exemptionAt(amti, info.filingStatus);
  // Earned income is federal Form 1040 line 1z, as line 22 reads it (bindings.ts, exemptionFor).
  const earned = lines("form-1040.line.1z");
  const earnedIncome = earned?.ok ? (numberOrBlank(earned.value) ?? 0) : 0;
  return { low: childExemption(high, earnedIncome), high };
}

/* Line 24 for an AMTI and an exemption (the binding's arithmetic). */
function tentativeMinimumTax(amti: number, exemption: number): number {
  const base = atLeast(0, amti - exemption);
  return base > 0 ? roundDollars(base * TENTATIVE_MINIMUM_TAX_RATE) : 0;
}

/*
 * Line 24 is more than line 25 for every line 21 from `low` to `high` and every
 * exemption line 22 can take ("files"), for none of them ("does_not_file"),
 * else "waits". Line 24 never falls as line 21 rises.
 */
function owesAmtBetween(
  low: Amount,
  high: Amount,
  lines: LineLookup,
  info: SchedulePFilingInfo,
): LinesVerdict {
  if (low === "gap" || high === "gap") return "gap";
  if (low === undefined || high === undefined) return "waits";
  const line25 = lineAmount(lines, LINE_25);
  if (line25 === "gap") return "gap";
  if (line25 === undefined) return "waits";
  const lowRange = exemptionRange(lines, info, low);
  const highRange = exemptionRange(lines, info, high);
  if (lowRange === undefined || highRange === undefined) return "waits";
  if (tentativeMinimumTax(low, lowRange.high) > line25) return "files";
  if (tentativeMinimumTax(high, highRange.low) <= line25) return "does_not_file";
  return "waits";
}

const owesAmtOn = (line21: Amount, lines: LineLookup, info: SchedulePFilingInfo) =>
  owesAmtBetween(line21, line21, lines, info);

/*
 * Line 21 while line 20 waits on the AMT NOL carryover: line 20 is at least 0
 * and at most "90% of the amount on line 19"
 * (ca-540-sched-p-inst-2025::sec::step-3-amt-nol-deduction-for-the-current-year::b01),
 * so line 21 is between the binding's line 21 with those two amounts.
 */
function line21WhileLine20Waits(lines: LineLookup, info: SchedulePFilingInfo): [Amount, Amount] {
  const line19 = lineAmount(lines, "1.line.19_combine_lines_14_through_18");
  if (typeof line19 !== "number") return [line19, line19];
  const line21With = (line20: number) => {
    const bind = SCHEDULE_P_BINDINGS[LINE_21] as (form: unknown, info: unknown) => unknown;
    return bindingAmount(
      bind(viewOf(lines, { [fullId("1.line.20_amt_nol_deduction")]: line20 }), info),
    );
  };
  return [line21With(amtNolDeduction(line19, line19)), line21With(0)];
}

/* "You owe AMT": line 26, else line 21 against line 25 while line 26 waits. */
function owesAmt(lines: LineLookup, info: SchedulePFilingInfo): LinesVerdict {
  const line26 = lineAmount(lines, LINE_26);
  if (line26 === "gap") return "gap";
  if (line26 !== undefined) return line26 > 0 ? "files" : "does_not_file";
  const line21 = lineAmount(lines, LINE_21);
  if (line21 !== undefined) return owesAmtOn(line21, lines, info);
  const [low, high] = line21WhileLine20Waits(lines, info);
  return owesAmtBetween(low, high, lines, info);
}

/*
 * A Section A1 credit on line 5.
 *
 * DECISION (2026-12-02, by the author, schedule-p-3): the schedule files with
 * the child and dependent care credit, even when Form 540's boxes say credits
 * are not limited.
 * - Form 540 Box C: "No: Your credits are not limited. Go to the instructions
 *   for line 40" (ca-540-inst-2025::sec::box-c::b02).
 * - Schedule P (540): "Attach it ... if ... You have credits that are reported
 *   in Part III, Section A1" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).
 * The engine follows Schedule P (540): R&TC 17039(c)(1) lets no credit but the
 * listed ones reduce tax below the tentative minimum tax
 * (ca-rtc-2025::sec::s17039::c-1), and this credit is not listed.
 */
export function sectionA1Credit(lines: LineLookup): LinesVerdict {
  const credit = lineAmount(lines, LINE_5_CREDIT);
  if (credit === "gap") return "gap";
  return credit !== undefined && credit > 0 ? "files" : "does_not_file";
}

/* "line 21, is more than ... line 22, and you have one or more adjustments on ... line 4 or line 7 through line 13l". */
export function adjustmentsOverExemption(
  lines: LineLookup,
  info: SchedulePFilingInfo,
): LinesVerdict {
  const adjustments = ADJUSTMENT_LINES.map((line) => lineAmount(lines, line));
  const hasAdjustment = adjustments.some((amount) => typeof amount === "number" && amount !== 0);
  if (!hasAdjustment) return adjustments.includes("gap") ? "gap" : "does_not_file";
  const line21 = lineAmount(lines, LINE_21);
  if (line21 === "gap") return "gap";
  if (line21 === undefined) return "waits";
  const line22 = lineAmount(lines, LINE_22);
  if (line22 === "gap") return "gap";
  const range =
    line22 === undefined ? exemptionRange(lines, info, line21) : { low: line22, high: line22 };
  if (range === undefined) return "waits";
  if (line21 > range.high) return "files";
  return line21 <= range.low ? "does_not_file" : "waits";
}

/* Line 21 refigured by the bindings with lines 7 to 13 at 0. */
function line21WithoutLines7To13(lines: LineLookup, info: SchedulePFilingInfo): Amount {
  const replaced: Record<string, unknown> = Object.fromEntries(
    LINES_7_TO_13.map((line) => [fullId(line), 0]),
  );
  let amount: Amount;
  for (const line of REFIGURED_TO_LINE_21) {
    const bind = SCHEDULE_P_BINDINGS[line] as (form: unknown, info: unknown) => unknown;
    amount = bindingAmount(bind(viewOf(lines, replaced), info));
    if (amount === "gap") return amount;
    replaced[fullId(line)] = amount;
  }
  return amount;
}

/* "The total of Part I, line 7 through line 13 is negative and you would be liable for AMT without" them. */
function liableWithoutNegativeLines(lines: LineLookup, info: SchedulePFilingInfo): LinesVerdict {
  const amounts = LINES_7_TO_13.map((line) => lineAmount(lines, line));
  if (amounts.includes("gap")) return "gap";
  if (sum(...amounts) >= 0) return "does_not_file";
  return owesAmtOn(line21WithoutLines7To13(lines, info), lines, info);
}

/* Who must file, read from the form's lines on the settled return. */
export function schedulePLinesVerdict(lines: LineLookup, info: SchedulePFilingInfo): LinesVerdict {
  if (info.mustFile?.["form-540"]?.value !== true) return "does_not_file";
  const rdp = rdpLinesVerdict(lines, info);
  if (rdp !== undefined) return rdp;
  return firstOf([
    sectionA1Credit(lines),
    owesAmt(lines, info),
    adjustmentsOverExemption(lines, info),
    liableWithoutNegativeLines(lines, info),
  ]);
}
