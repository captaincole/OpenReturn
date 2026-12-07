/*
 * MANUAL EDIT: Schedule CA (540) lines spread into bindings.ts. Column A copies
 * the federal Schedule 1 line (ca-540-sched-ca-inst-2025, "Column A – Federal
 * Amounts"); columns B and C follow the line's instruction, cited per line.
 */

import type { FormSpec } from "../../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported } from "../../../types.js";
import { agTransportDeductionReduction } from "../3547/deductionReduction.js";
import { isUnsupportedResult } from "../3801/context.js";
import { scheduleEAdjustment } from "../3801/worksheetBindings.js";
import { freshFruitDeductionReduction } from "../3814/deductionReduction.js";
import { highRoadDeductionReduction, highRoadWith3801Gap } from "../3820/deductionReduction.js";
import { homelessHiringDeductionReduction } from "../3831/deductionReduction.js";
import type { DepreciationAdjustment } from "./activities.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];

/* A Schedule 1 line copied into column A; blank when the federal line is blank or 0 (an empty total). */
const copy = (federalId: string) => (form: Record<string, unknown>) => {
  const amount = numberOrBlank(form[`schedule-1.${federalId}`]);
  return amount === 0 ? undefined : amount;
};

/* Column A copies: Section B lines 2 and 8, Section C lines 16–25. */
const COPIED: Array<[keyof ScheduleCa, string]> = [
  ["0.line.b2a_federal", "0.line.2a"],
  ["1.line.b8b_federal", "0.line.8b"],
  ["1.line.b8h_federal", "0.line.8h"],
  ["1.line.b8i_federal", "0.line.8i"],
  ["1.line.b8k_federal", "0.line.8k"],
  ["2.line.c16_federal", "1.line.16"],
  ["2.line.c19a_federal", "1.line.19a"],
  ["2.line.c20_federal", "1.line.20"],
  ["3.line.c24a_federal", "1.line.24a"],
  ["3.line.c24d_federal", "1.line.24d"],
  ["3.line.c24e_federal", "1.line.24e"],
  ["3.line.c24f_federal", "1.line.24f"],
  ["3.line.c24h_federal", "1.line.24h"],
  ["3.line.c24i_federal", "1.line.24i"],
  ["3.line.c25_federal", "1.line.25"],
];

const LINE_24_SUBTRACTIONS = [
  "3.line.c24b_subtractions",
  "3.line.c24c_subtractions",
  "3.line.c24d_subtractions",
  "3.line.c24f_subtractions",
  "3.line.c24g_subtractions",
  "3.line.c24i_subtractions",
  "3.line.c24j_subtractions",
  "3.line.c24z_subtractions",
] as const;

/* A depreciation adjustment's column, or why it is not figured. */
function depreciationColumn(
  adjustment: DepreciationAdjustment | undefined,
  side: "subtraction" | "addition",
) {
  if (!adjustment || adjustment.waits) return undefined;
  if (adjustment.gap) return unsupported(adjustment.gap);
  return adjustment[side] > 0 ? adjustment[side] : undefined;
}

/*
 * Line 5 column B or C. With FTB 3801 filed, its Schedule E worksheet total
 * 2(e): positive in column C, negative in column B as a positive amount
 * (ca-3801-inst-2025::sec::individuals::b01; "Use form FTB 3801 to figure the
 * total adjustment for line 5", ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01).
 * Otherwise FTB 3885A line 8a/14a in column B, 8b/14b in column C
 * (ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01), plus each K-1's
 * California adjustment, column (c) of its California Schedule K-1 (565, 568,
 * 100S or 541; ::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b02):
 * more California income in column C, less in column B. Column C also adds
 * FTB 3547 line 3 (only when no California K-1 column (c) adjustment is
 * stated, so it is not double-counted on top of k1Column), FTB 3814 line 3 and
 * FTB 3831 line 2, the K-1 credits that reduce the entity's deduction (each
 * deductionReduction.ts); with FTB 3801 filed that amount is a gap.
 */
/*
 * "Section 179D of the Internal Revenue Code, relating to energy efficient
 * commercial buildings deduction, shall not apply" (ca-rtc-2025::sec::s17257.2::text):
 * the federal Form 7205 deduction and the lower basis it leaves are not
 * California's. No FTB instruction in the corpus says where the add-back and
 * the basis difference go, so lines 3 and 5 are a gap (federal/7205/QUESTIONS.md).
 */
const CA_SECTION_179D_GAP =
  "The federal return takes the section 179D deduction (Form 7205) and lowers the property's basis by it, and California does not allow it (ca-rtc-2025::sec::s17257.2::text); the engine does not figure the California add-back or the FTB 3885A basis difference.";

const AG_TRANSPORT_WITH_3801_GAP =
  "FTB 3547 line 3 (a K-1 donated agricultural products transportation credit) reduces the entity's deduction for the same costs (ca-3547-form-2025::sec::d-definitions::b04), and with FTB 3801 filed the K-1's California difference goes through FTB 3801's Schedule E worksheet, which does not take it.";
const FRESH_FRUIT_WITH_3801_GAP =
  "FTB 3814 line 3 (a K-1 new donated fresh fruits or vegetables credit) reduces the entity's deduction for the same costs (ca-3814-inst-2025::sec::line-1::b01), and with FTB 3801 filed the K-1's California difference goes through FTB 3801's Schedule E worksheet, which does not take it.";

const HOMELESS_HIRING_WITH_3801_GAP =
  "FTB 3831 line 2 (a K-1 Homeless Hiring Tax Credit) reduces the entity's wage deduction (ca-3831-form-2025::sec::f-limitations::b01), and with FTB 3801 filed the K-1's California difference goes through FTB 3801's Schedule E worksheet, which does not take it.";

/*
 * Column C: the credits that reduce the deduction for the same costs, FTB
 * 3547's, FTB 3814's, FTB 3831's and FTB 3820's (each deductionReduction.ts).
 * Undefined while one waits; a gap passes through.
 */
function sameCostCredits(info: ScheduleCaFilingInfo, line: "line3" | "line5" | "line6") {
  const agTransport = agTransportDeductionReduction(info, line);
  const freshFruit = freshFruitDeductionReduction(info, line);
  // FTB 3831: the wages paid to the eligible individuals (3831/deductionReduction.ts).
  const homelessHiring = homelessHiringDeductionReduction(info, line);
  if (isUnsupportedResult(freshFruit)) return freshFruit;
  const highRoad = highRoadDeductionReduction(info, line);
  if (isUnsupportedResult(highRoad)) return highRoad;
  if (
    agTransport === undefined ||
    freshFruit === undefined ||
    homelessHiring === undefined ||
    highRoad === undefined
  ) {
    return undefined;
  }
  const total = agTransport + freshFruit + homelessHiring + highRoad;
  return { agTransport, freshFruit, homelessHiring, highRoad, total };
}

/* Column B takes none of them. */
const NO_CREDITS = { agTransport: 0, freshFruit: 0, homelessHiring: 0, highRoad: 0, total: 0 };

export function line5Column(
  form: Record<string, unknown>,
  info: ScheduleCaFilingInfo,
  side: "subtraction" | "addition",
) {
  if (info.caSection179d?.rental) return unsupported(CA_SECTION_179D_GAP);
  const credits = side === "addition" ? sameCostCredits(info, "line5") : NO_CREDITS;
  if (credits === undefined || isUnsupportedResult(credits)) return credits;
  if (info.mustFile?.["form-3801"]?.value !== true) {
    const column = depreciationColumn(info.rentalDepreciationAdjustment, side);
    if (isUnsupportedResult(column)) return column;
    const k1 = info.caK1ScheduleEAdjustment;
    if (info.rentalDepreciationAdjustment?.waits || k1 === "waits") return undefined;
    const k1Column = side === "addition" ? atLeast(0, k1 ?? 0) : atLeast(0, -(k1 ?? 0));
    return positive(sum(column, credits.total, k1Column));
  }
  if (credits.agTransport > 0) return unsupported(AG_TRANSPORT_WITH_3801_GAP);
  if (credits.freshFruit > 0) return unsupported(FRESH_FRUIT_WITH_3801_GAP);
  if (credits.homelessHiring > 0) return unsupported(HOMELESS_HIRING_WITH_3801_GAP);
  if (credits.highRoad > 0) return highRoadWith3801Gap();
  const adjustment = scheduleEAdjustment(form, info);
  if (adjustment === undefined || isUnsupportedResult(adjustment)) return adjustment;
  const amount = side === "subtraction" ? -adjustment : adjustment;
  return amount > 0 ? amount : undefined;
}

/* An amount above 0, rounded; blank otherwise. */
const positive = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? roundDollars(amount) : undefined;

/*
 * Schedule D-1 line 38 against federal Form 4797 line 35, for the Schedule C
 * businesses that took the deduction: federal more is column B, California more
 * is column C (ca-540-sched-d1-inst-2025::sec::part-iv::b03). Only while
 * Schedule D-1 files; with no California difference it does not.
 */
function recaptureColumn(info: ScheduleCaFilingInfo, side: "subtraction" | "addition") {
  if (info.mustFile?.["schedule-d-1"]?.value !== true) return undefined;
  return depreciationColumn(info.scheduleD1Recapture, side);
}

/*
 * The Schedule C expenses the federal credits took off that California gives
 * back, all of them in one amount, each dollar once (businessCreditAddBack in
 * facts/kinds/activitiesOnReturn.ts, whose list marks each credit):
 * - Form 5884: "Enter the amount of the federal Work Opportunity Credit that
 *   reduced the federal deduction for wages on Schedule CA (540), Part I ...
 *   line 3, line 5, or line 6, column B" (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b07);
 *   "California has no similar credits."
 * - Form 8844: "The provisions of Section 280C(a) of the Internal Revenue Code
 *   (relating to rule for employment credits) shall not apply"
 *   (ca-rtc-2025::sec::s17270::b). The FTB names no Form 8844 adjustment, so
 *   column B gives those wages back the same way (8844 QUESTIONS.md item 11).
 *   The stated Forms 8932 and 8994 the same way: section 280C(a) is the rule
 *   that takes their credits off wages, for "sections 45A(a), 45P(a),
 *   45S(a)(1)(A), 51(a), and 1396(a)" (usc-26-2025::sec::s280c::a).
 * - Form 8846: Cal. R&TC § 17201(a),(c) adopts IRC Subchapter B deductions
 *   (not § 45B) and § 17024.5(b)(9) excludes federal tax credits, so IRC
 *   § 45B(c)'s disallowance does not apply (ca-rtc-2025::sec::s17201::a, ::c,
 *   ::s17024.5::b-9). Schedule C line 23's reduction comes back in column B.
 * - Form 8896: Cal. R&TC § 17201(c) adopts IRC Part IX except as otherwise
 *   provided and § 17024.5(b)(9) excludes references to federal tax credits, so
 *   IRC § 280C(d)'s reduction does not apply (ca-rtc-2025::sec::s17201::c,
 *   ::s17024.5::b-9). The Schedule C reduction comes back in column B.
 * - Form 8826: "California law conforms to this provision, but the maximum
 *   credit is $125" (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b04):
 *   no deduction for an amount the California credit (FTB 3548) allows. The
 *   whole federal reduction comes back here, and column C takes the
 *   California credit off (disabledAccessColumn).
 * - Form 8820: "Enter the amount of the federal Orphan Drug Credit that
 *   reduced the federal deduction for qualified clinical testing expenses on
 *   Schedule CA (540), Part I ... line 3, line 5, or line 6, column B"
 *   (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b08), on
 *   whichever Schedule C lines it lowered.
 * - Form 8941: "For California purposes, the full amount of insurance is
 *   deductible" (ftb-pub-1001-2025::sec::small-employer-health::b01): line 3,
 *   column B, "the amount taken as a federal credit"
 *   (::enter-on-schedule-ca-540-part-i-or-10::b01), Schedule C line 14's reduction.
 * Column B only.
 */
const businessCreditColumn = (info: ScheduleCaFilingInfo, side: "subtraction" | "addition") =>
  side === "subtraction" ? (info.caBusinessCreditAddBack ?? 0) : 0;

/*
 * FTB 3548 line 4: "This credit is taken in lieu of any deduction or credit
 * otherwise allowable for the same eligible access expenditures. Any deduction
 * allowed for these same expenditures must be reduced by the amount of credit"
 * (ca-3548-form-2025::sec::f-limitations::b03; the amount is the DECISION in
 * 3548/resolveInfo.ts). The federal Schedule C line holds the expenditures less
 * the federal credit, and column B gives that credit back (businessCreditColumn),
 * so column C takes the California credit off: each credit is its own entry.
 * Column C only; a gap or an answer that waits stops the line.
 */
function disabledAccessColumn(info: ScheduleCaFilingInfo, side: "subtraction" | "addition") {
  const credit = info.caDisabledAccessCredit;
  if (side === "subtraction" || credit === undefined) return 0;
  if (typeof credit === "number") return credit;
  return "gap" in credit ? unsupported(credit.gap) : undefined;
}

/*
 * The federal research credit reduced the Schedule C research expenses
 * (Form 6765 without the section 280C election). California "requires the
 * amount of research expenses to be reduced by the amount of the California
 * credit" (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b05):
 * the federal expenses go in column C and the California expenses after the
 * California credit in column B (::b06). The California credit is FTB 3523's
 * (researchColumn): 0 when FTB 3523 is decided not to file. With no California
 * research fact and no such decision the credit is not known, so line 3 is a gap.
 */
export const CA_RESEARCH_GAP =
  "The federal research credit (Form 6765 line 28) reduced the Schedule C research expenses, and California reduces them by its own research credit instead (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b05, ::b06); the return has no California research credit fact (ca_research_credit, FTB 3523) and no decision that FTB 3523 does not file, so the California credit is not known.";

/*
 * "Use form FTB 3801 ... to figure the total adjustment for line 3 if you have:
 * One or more passive activities that produce a loss. One or more passive
 * activities that produce a loss and any nonpassive activity reported on
 * federal Schedule C" (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b02).
 * A nonpassive business's FTB 3885A difference passes through FTB 3801 as it
 * is. A passive Schedule C business is not on the engine's FTB 3801
 * (3801/formScope.ts, PASSIVE_BUSINESS_GAP), so with FTB 3801 filed line 3 is a gap.
 */
const PASSIVE_BUSINESS_LINE_3_GAP =
  "FTB 3801 files and a Schedule C business is passive (no material participation): line 3 takes its California amount from FTB 3801 (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b02), and the engine's FTB 3801 does not take a passive Schedule C business.";

/*
 * DECISION (2026-11-28, by the author): Schedule CA (540) line 3 shows the
 * research difference as two credits, not as two expense amounts.
 * - FTB Pub 1001: "Enter the amount of research expenses deducted on your
 *   federal return on Schedule CA (540), Part I ... line 3 ... column C. Enter
 *   the amount of California research expenses after reduction for
 *   California research credit on ... column B"
 *   (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b06).
 * - Schedule CA (540): the adjustments to federal business income "generally
 *   are necessary because of the difference between California and federal
 *   law relating to ... special credits"
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01).
 * Column B gives back the federal credit that lowered the federal deduction
 * (Form 6765 line 28 as placed, the same entry as the other federal credits,
 * businessCreditColumn) and column C takes off FTB 3523 line 17a or 31a (the
 * same entry as FTB 3548's credit, decision A149). California AGI is the
 * same either way; the engine does not know the research expenses that are
 * not QREs, which the gross entries would need.
 */
function researchColumn(info: ScheduleCaFilingInfo, side: "subtraction" | "addition") {
  if (side === "subtraction") return info.caFederalResearchReduction ?? 0;
  const credit = info.caResearchCreditReduction;
  if (credit === undefined || typeof credit === "number") return credit ?? 0;
  return "gap" in credit ? unsupported(credit.gap) : undefined;
}

/*
 * Line 3 column B or C: a California employee's profit or loss, plus the FTB
 * 3885A business difference, the Schedule D-1 Part IV difference and, in
 * column B, the expenses the federal business credits took off. Column C also
 * adds FTB 3547 line 2 and FTB 3814 line 2 when the costs they credit were
 * deducted on Schedule C, and FTB 3831 line 1 when the wages were (each
 * deductionReduction.ts).
 */
export function line3Column(info: ScheduleCaFilingInfo, side: "subtraction" | "addition") {
  if (info.caPassiveBusiness && info.mustFile?.["form-3801"]?.value === true) {
    return unsupported(PASSIVE_BUSINESS_LINE_3_GAP);
  }
  const californiaCredit = info.caResearchCreditReduction;
  if (info.caFederalResearchReduction !== undefined && californiaCredit === undefined) {
    return unsupported(CA_RESEARCH_GAP);
  }
  if (info.caSection179d?.business) return unsupported(CA_SECTION_179D_GAP);
  const research = researchColumn(info, side);
  if (typeof research !== "number") return research;
  const credits = side === "addition" ? sameCostCredits(info, "line3") : NO_CREDITS;
  if (credits === undefined || isUnsupportedResult(credits)) return credits;
  const sameCost = credits.total;
  const employee =
    side === "subtraction" ? info.caEmployeeAmounts?.netProfit : info.caEmployeeAmounts?.netLoss;
  const depreciation = depreciationColumn(info.businessDepreciationAdjustment, side);
  if (depreciation !== undefined && typeof depreciation !== "number") return depreciation;
  if (info.businessDepreciationAdjustment?.waits) return undefined;
  const recapture = recaptureColumn(info, side);
  if (recapture !== undefined && typeof recapture !== "number") return recapture;
  const disabledAccess = disabledAccessColumn(info, side);
  if (typeof disabledAccess !== "number") return disabledAccess;
  const total =
    (employee ?? 0) +
    (depreciation ?? 0) +
    (recapture ?? 0) +
    businessCreditColumn(info, side) +
    disabledAccess +
    research +
    sameCost;
  return positive(total);
}

/*
 * The federal wage credits reduce Schedule F lines 22 and 15, and Schedule CA
 * lists "Employer wage expense for the federal Work Opportunity Credit" and the
 * "Small Employer Health Insurance Credit" among the business deductions that
 * differ (ca-540-sched-ca-inst-2025::sec::business-deductions-related-to::b01).
 * The farm's stated employmentCredits add the credits no employee fact
 * figures (Forms 5884, 8844, 8932, 8994) and do not say which, so the
 * California amount is not known. The Form 5884, Form 8844 and Form 8932 parts
 * that the employee facts figure are known (caFarmLaborCredits).
 */
const FARM_WAGE_CREDIT_GAP =
  "A stated federal wage credit (Forms 5884, 8844, 8932, 8994 on Schedule F line 22, or Form 8941 on line 15) reduced the farm's deduction, and California's business deductions differ for the Work Opportunity Credit and the Small Employer Health Insurance Credit (ca-540-sched-ca-inst-2025::sec::business-deductions-related-to::b01); the farm fact does not split those credits by form.";

/*
 * Line 6 columns B and C: the adjustments "generally are necessary because of
 * the difference between California and federal law relating to depreciation
 * methods, special credits, NOLs, and accelerated write-offs"
 * (ca-540-sched-ca-inst-2025::sec::line-6-farm-income-or-loss::b01). The
 * depreciation difference is each farm's Schedule F line 14 against the
 * California amount the farmer states (statedDepreciation.ts): federal more in
 * column C, California more in column B; blank while one waits. With a stated
 * wage credit the California amount is not known (a gap). The labor hired that the Form 5884, Form 8844 and Form
 * 8932 credits of the farms' own employees took off goes in column B, once
 * for all:"Enter the amount of the federal Work Opportunity Credit that reduced
 * the federal deduction for wages on Schedule CA (540), Part I ... line 3,
 * line 5, or line 6, column B"
 * (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b07), and
 * section 280C(a) does not apply for California (ca-rtc-2025::sec::s17270::b;
 * line3Column). A passive farm, which needs FTB 3801, is already a gap on
 * federal line 34.
 */
export function line6Column(info: ScheduleCaFilingInfo, side: "subtraction" | "addition") {
  const farms = info.farms ?? [];
  const figured = info.caFarmLaborCredits;
  const employmentCredits = sum(...farms.map((farm) => farm.value.employmentCredits));
  const otherCredits =
    employmentCredits > (figured?.credit ?? 0) ||
    farms.some((farm) => (farm.value.smallEmployerHealthCredit ?? 0) > 0);
  if (otherCredits) return unsupported(FARM_WAGE_CREDIT_GAP);
  if (info.farmDepreciationAdjustment?.waits) return undefined;
  const depreciation = info.farmDepreciationAdjustment?.[side] ?? 0;
  // MANUAL EDIT: and the Form 8881 credit's reduction of the farm's deduction (farmPlanCredit.ts).
  if (side === "subtraction") {
    return positive(sum(figured?.reduction, depreciation, info.caFarmPlanCredit));
  }
  // Column C: FTB 3547 and FTB 3814 line 2, FTB 3831 line 1, when deducted on Schedule F (each deductionReduction.ts).
  const credits = sameCostCredits(info, "line6");
  if (credits === undefined || isUnsupportedResult(credits)) return credits;
  return positive(credits.total + depreciation);
}

export function answerLines(): Bindings {
  const bindings: Record<string, unknown> = Object.fromEntries(
    COPIED.map(([field, federal]) => [field, copy(federal)]),
  );
  return {
    ...(bindings as Bindings),
    // Lines 2b, 19b and 19c: alimony.ts.
    /*
     * Line 3 column B: "enter the amount of federal business income from line 3,
     * column A, on line 3, column B"; column C the loss
     * (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04), as the
     * taxpayer states them; and FTB 3885A line 8a/14a or 8b/14b
     * (ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01).
     */
    "0.line.b3_subtractions": (_, info) => line3Column(info, "subtraction"),
    "0.line.b3_additions": (_, info) => line3Column(info, "addition"),
    // Line 5: FTB 3801's Schedule E adjustment when it files, else FTB 3885A (line5Column).
    "0.line.b5_subtractions": (form, info) => line5Column(form, info, "subtraction"),
    "0.line.b5_additions": (form, info) => line5Column(form, info, "addition"),
    // MANUAL EDIT: line 6 column A copies Schedule 1 line 6; columns B and C (line6Column).
    "0.line.b6_federal": copy("0.line.6"),
    "0.line.b6_subtractions": (_, info) => line6Column(info, "subtraction"),
    "0.line.b6_additions": (_, info) => line6Column(info, "addition"),
    // Lines 15 and 17 column B: not allowed to a California employee (::line-11-through-line-25::b02).
    "2.line.c15_subtractions": (_, info) =>
      positive(info.caEmployeeAmounts?.selfEmploymentTaxDeduction),
    "2.line.c17_subtractions": (_, info) =>
      positive(info.caEmployeeAmounts?.selfEmployedHealthInsurance),
    // Line 24i: "Enter the amount from column A in column B" (::line-11-through-line-25::b07).
    "3.line.c24i_subtractions": (form) => numberOrBlank(form["3.line.c24i_federal"]),
    // Line 25: "Add line 24a through line 24z", column B.
    "3.line.c25_subtractions": (form) =>
      sumOrBlank(...LINE_24_SUBTRACTIONS.map((field) => numberOrBlank(form[field]))),
  };
}
