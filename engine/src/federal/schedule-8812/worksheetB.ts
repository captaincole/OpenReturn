/*
 * MANUAL EDIT: Credit Limit Worksheet B of the Schedule 8812 instructions
 * (irs-1040s8-inst-2025::sec::credit-limit-worksheet-b-keep-for-your-records::b01–b03,
 * credit-limit-worksheet-b-continued::b01–b02). It applies with a qualifying
 * child under 17 and a Form 8396, 8839, 5695 Part I or 8859 credit
 * (irs-1040s8-inst-2025::sec::line-21::b03). Line 14 is the part of the child
 * tax credit that those credits must leave room for; Form 8396 reads it in
 * place of Form 1040 line 19. It reads no Schedule 8812 line after line 12, so
 * it makes no cycle with line 13.
 *
 * Lines 7, 8 and 10 are the same amounts as Schedule 8812 lines 21, 22 and 24:
 * both read the helpers here. Lines are read by full field id, so any form's
 * accessor works. A caller skips this worksheet when Form 2555 files
 * (irs-1040s8-inst-2025::sec::line-21::b03). Puerto Rico residence is the
 * puerto_rico.residence fact (puertoRico.ts).
 */

import type { FormAccessor } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  eicOutcome,
  MEDICAID_WAIVER_CHOICE_GAP,
  ownLine1z,
  type EicOutcomeInfo,
} from "../schedule-eic/outcome.js";
import { scheduleSEGapsForLine18a, selfEmployedForLine18a } from "./earnedIncomeGap.js";
import type { Schedule8812FilingInfo } from "./filingInfo.js";
import { bonaFidePuertoRicoResident, puertoRicoWithheldTaxes } from "./puertoRico.js";
import { tier1RailroadTaxes, type RrtaInfo } from "./rrta.js";

type Lines = FormAccessor<object>;

export type WorksheetBInfo = EicOutcomeInfo &
  RrtaInfo &
  Pick<
    Schedule8812FilingInfo,
    | "w2SocialSecurityTaxWithheld"
    | "schedule8812MedicareTaxWithheld"
    | "puertoRicoResidence"
    | "schedule8812EarnedIncome"
  >;

// Line 2 and Schedule 8812 line 16b: "× $1,700" for each qualifying child.
export const ADDITIONAL_CREDIT_PER_CHILD = 1_700;
// Line 4 and line 19: "Subtract $2,500 from the amount on line 3".
export const EARNED_INCOME_FLOOR = 2_500;
// Line 5 and line 20: "Multiply the amount on line 4 by 15% (0.15)".
export const EARNED_INCOME_RATE = 0.15;
// Line 6 and line 20 Next: "is the amount $5,100 or more?"
export const PART_II_B_MINIMUM = 5_100;

/*
 * Line 2d & 2e of the Earned Income Worksheet: when any spouse used the farm
 * optional method (Schedule SE line 15), line 2e is min(line 2c, line 2d) for a
 * profit, or line 2c for a loss (irs-1040s8-inst-2025::sec::earned-income-worksheet::b03).
 */
function farmEarnedIncome(line2c: number, info: WorksheetBInfo): number | Unsupported {
  const people = info.scheduleSEPeople ?? [];
  let line2d = 0;
  let usedFarmOptional = false;
  for (const person of people) {
    const value = person.lines["1.line.15"];
    if (isUnsupported(value)) return value;
    if (typeof value === "number") {
      usedFarmOptional = true;
      line2d += value;
    }
  }
  if (!usedFarmOptional) return line2c;
  return line2c > 0 ? Math.min(line2c, line2d) : line2c;
}

/*
 * Line 3 and Schedule 8812 line 18a, the Earned Income Worksheet
 * (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01–b04):
 * - Lines 1a–1b: Form 1040 line 1z + nontaxable combat pay. "Disregard community
 *   property laws": line 1z with the filer's own wages, not Form 8958 column B (ownLine1z).
 * - Lines 2a–2e (when filing Schedule C, F, or SE): statutory employee income,
 *   Schedule C line 31, and Schedule F line 34 (capped by Schedule SE line 15
 *   under the farm optional method when profitable).
 * - Line 3: combine 1a, 1b, 2a, 2b, 2e; if 0 or less, stop and enter 0.
 * - Lines 4–7: subtract Medicaid waiver payments (gap when > 0) and Schedule 1
 *   line 15 (deductible part of SE tax).
 */
export function earnedIncome(form: Lines, info: WorksheetBInfo): number | Unsupported | undefined {
  const parts = info.schedule8812EarnedIncome;
  if (parts?.gap !== undefined) return unsupported(parts.gap);
  if (parts?.waits === true) return undefined;
  const selfEmployed = selfEmployedForLine18a(form, info);
  if (!selfEmployed && sum(form["schedule-1.0.line.8s"]) > 0) {
    return unsupported(MEDICAID_WAIVER_CHOICE_GAP);
  }
  const line1a = ownLine1z(form, info);
  if (line1a === undefined) return undefined;
  const line1b = roundDollars(info.w2NontaxableCombatPay ?? 0);
  if (!selfEmployed) return atLeast(0, sum(line1a, line1b));
  const seGap = scheduleSEGapsForLine18a(info);
  if (seGap !== undefined) return unsupported(seGap);
  const line2a = parts?.statutoryEmployeeIncome ?? 0;
  const line2b =
    parts !== undefined
      ? (parts.businessNetProfit ?? 0)
      : (numberOrBlank(form["schedule-c.0.line.31"]) ?? 0);
  const line2c = parts?.farmNetProfit ?? 0;
  const line2e = farmEarnedIncome(line2c, info);
  if (isUnsupported(line2e)) return line2e;
  const line3 = sum(line1a, line1b, line2a, line2b, line2e);
  if (line3 <= 0) return 0;
  if (sum(form["schedule-1.0.line.8s"]) > 0) return unsupported(MEDICAID_WAIVER_CHOICE_GAP);
  const seFiles = info.mustFile?.["schedule-se"]?.value;
  let line5: number | undefined;
  if (seFiles === false) {
    line5 = 0;
  } else if (seFiles === true) {
    line5 = numberOrBlank(form["schedule-1.1.line.15"]);
  } else if (numberOrBlank(form["schedule-1.1.line.15"]) !== undefined) {
    line5 = numberOrBlank(form["schedule-1.1.line.15"]);
  }
  if (line5 === undefined) return undefined;
  return atLeast(0, line3 - line5);
}

// Lines 4 and 5 (Schedule 8812 lines 19 and 20): 15% of earned income over $2,500; "No ... enter -0-".
export const earnedIncomeCredit15Percent = (earned: number): number =>
  earned > EARNED_INCOME_FLOOR
    ? roundDollars((earned - EARNED_INCOME_FLOOR) * EARNED_INCOME_RATE)
    : 0;

/*
 * Line 7 and Schedule 8812 line 21, the Additional Medicare Tax and RRTA Tax
 * Worksheet: W-2 boxes 4 and 6, plus Form 8959 line 7, less Form 8959 line 22,
 * plus half of Form 8959 line 13 (lines 1 to 7), plus the tier 1 railroad
 * taxes of lines 8 to 15 (rrta.ts). Without Form 8959 or RRTA it is boxes 4
 * and 6. A bona fide resident of Puerto Rico adds Forms 499R-2/W-2PR boxes 21
 * and 23 (line-21::b01); undefined while they or a Form CT-2 answer are missing.
 */
export function withheldSocialSecurityAndMedicare(
  form: Lines,
  info: WorksheetBInfo,
): number | Unsupported | undefined {
  const puertoRico = puertoRicoWithheldTaxes(info);
  const railroad = tier1RailroadTaxes(form, info);
  if (puertoRico === undefined || railroad === undefined) return undefined;
  if (typeof railroad !== "number") return railroad;
  const line22Of8959 = sum(form["form-8959.0.line.22_additional_medicare_tax_withholding_wages"]);
  return roundDollars(
    sum(
      info.w2SocialSecurityTaxWithheld,
      info.schedule8812MedicareTaxWithheld,
      puertoRico,
      form["form-8959.0.line.7_additional_medicare_tax_wages"],
      sum(form["form-8959.0.line.13_additional_medicare_tax_se"]) / 2,
      railroad,
    ) - line22Of8959,
  );
}

// Line 8 and Schedule 8812 line 22: Schedule 1 line 15 and Schedule 2 lines 5, 6 and 13.
export const scheduleOneAndTwoTaxes = (form: Lines): number =>
  sum(
    form["schedule-1.1.line.15"],
    form["schedule-2.0.line.5_ss_medicare_tax_unreported_tips"],
    form["schedule-2.0.line.6_uncollected_ss_medicare_tax_wages"],
    form["schedule-2.0.line.13_uncollected_ss_medicare_rrta_tax_w2"],
  );

/*
 * Line 10 and Schedule 8812 line 24: Form 1040 line 27a plus Schedule 3 line 11.
 * Line 27a is blank with no EIC, so its outcome tells no EIC (0) from an EIC
 * still waiting.
 */
export function eicAndScheduleThreeLine11(
  form: Lines,
  info: WorksheetBInfo,
): number | Unsupported | undefined {
  const eic = eicOutcome(form, info);
  if (eic.kind === "unsupported") return unsupported(eic.reason);
  if (eic.kind === "waiting") return undefined;
  const line27a = eic.kind === "credit" ? numberOrBlank(form["form-1040.line.27a"]) : 0;
  if (line27a === undefined) return undefined;
  return sum(line27a, form["schedule-3.0.line.11"]);
}

/*
 * Lines 6 to 11. Line 6: "No. If you are a bona fide resident of Puerto Rico
 * and line 5 above is less than line 1 above, go to line 7. Otherwise ...
 * enter -0- on line 11"; "Yes. If line 5 above is equal to or more than line 1
 * above ... enter -0- on line 11" (credit-limit-worksheet-b-keep-for-your-records::b02).
 */
function line11Of(
  form: Lines,
  info: WorksheetBInfo,
  line1: number,
  line2: number,
  line5: number,
): number | Unsupported | undefined {
  const toLine7 = line2 >= PART_II_B_MINIMUM || bonaFidePuertoRicoResident(info);
  if (!toLine7 || line5 >= line1) return 0;
  const line7 = withheldSocialSecurityAndMedicare(form, info);
  if (typeof line7 !== "number") return line7;
  const line9 = sum(line7, scheduleOneAndTwoTaxes(form));
  const line10 = eicAndScheduleThreeLine11(form, info);
  if (typeof line10 !== "number") return line10;
  return atLeast(0, line9 - line10);
}

/* Line 14, or why it cannot be figured; undefined while an input waits. */
export function worksheetBLine14(
  form: Lines,
  info: WorksheetBInfo,
): number | Unsupported | undefined {
  const line1 = numberOrBlank(form["schedule-8812.0.line.12_credit_after_phaseout"]);
  const children = numberOrBlank(form["schedule-8812.0.line.4_qualifying_children_under_17"]);
  if (line1 === undefined || children === undefined) return undefined;
  const line2 = children * ADDITIONAL_CREDIT_PER_CHILD;
  const line3 = earnedIncome(form, info);
  if (typeof line3 !== "number") return line3;
  const line5 = earnedIncomeCredit15Percent(line3);
  const line11 = line11Of(form, info, line1, line2, line5);
  if (typeof line11 !== "number") return line11;
  const line12 = Math.max(line5, line11);
  const line13 = Math.min(line2, line12);
  // "Is the amount on line 13 ... more than the amount on line 1? No. Subtract ... Yes. Enter -0-."
  return line13 > line1 ? 0 : line1 - line13;
}
