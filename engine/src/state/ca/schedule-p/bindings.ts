/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { lookupStandardDeduction } from "../../../data/standardDeduction.js";
import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { ISO_SOLD_IN_YEAR_UNSUPPORTED } from "../../../isoSpread.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { FilingStatus } from "../../../values.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { CALIFORNIA_PART_UNSUPPORTED } from "./californiaPart.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { gapIn, lastBalance } from "./gaps.js";
import {
  amtNolDeduction,
  childExemption,
  exemptionAt,
  TENTATIVE_MINIMUM_TAX_RATE,
} from "./lines.js";
import {
  childCareCreditRow,
  otherStateCreditRow,
  priorYearAmtCreditRow,
  pteCreditRowBindings,
} from "./partIII.js";
import { prisonLaborCreditRow } from "./prisonLaborRow.js";
import { sectionA2FilmCreditRows } from "./sectionA2.js";
import { sectionB1Bindings } from "./sectionB1Bindings.js";
import { sectionB2PassiveCreditRows } from "./sectionB2.js";
import { sectionCBindings } from "./sectionC.js";
import { statedAdjustment, statedAdjustmentBindings } from "./statedAdjustments.js";
import type { ScheduleP } from "./types.js";

type Bindings = Partial<{ [K in keyof ScheduleP]: BindingFn<ScheduleP, SchedulePFilingInfo, K> }>;
type Form = FormAccessor<ScheduleP>;

/*
 * Line 22 for an AMTI: the Exemption Worksheet, with lines 7 to 10 for
 * certain children under age 24: "Enter the smaller of line 6 or line 9"
 * (ca-540-sched-p-inst-2025::sec::exemption-worksheet::b02), line 9 being
 * $9,750 plus "your earned income", which "includes wages, tips, and other
 * payments received for personal services performed" (::exemption-worksheet::b03):
 * federal Form 1040 line 1z. Undefined while the child's answers are missing.
 */
export function exemptionFor(
  form: Form,
  info: SchedulePFilingInfo,
  amti: number,
  status: FilingStatus,
): number | undefined {
  const line6 = exemptionAt(amti, status);
  if (info.childExemptionWaits === true) return undefined;
  if (info.childExemptionLimited !== true) return line6;
  return childExemption(line6, numberOrBlank(form["form-1040.line.1z"]) ?? 0);
}

/*
 * Part I line 21, the married/RDP filing separately worksheet
 * (ca-540-sched-p-inst-2025::sec::line-21-alternative-minimum-taxable-income-amti::b01):
 * above $479,188, add 25% of the excess, capped at $61,830.
 */
const MFS_LINE_21_THRESHOLD = 479188;
const MFS_LINE_21_RATE = 0.25;
const MFS_LINE_21_CAP = 61830;

/*
 * MANUAL EDIT: line 16 adds back the regular NOL deductions, and line 20 takes
 * away the NOL "refigure[d] ... for AMT purposes" on another FTB 3805V, FTB
 * 3805Z, FTB 3807 or FTB 3809 "using your AMT income and expense amounts"
 * (ca-540-sched-p-inst-2025::sec::line-20-amt-net-operating-loss-nol-deduction::b01,
 * ::step-1-amt-nol-for-prior-year::b01). The taxpayer states the AMT NOL
 * carryover (ca_amt.nol_carryover), and the resolver asks for it on a return
 * that carries a regular NOL. While it is missing, lines 20 and 21 wait: read
 * as 0, line 20 would leave the whole NOL in AMTI and print an AMT that may
 * not exist.
 */
const deductsRegularNol = (form: Form) => sum(form["0.line.16_nol_deductions"]) > 0;

/*
 * Line 24 while line 21 waits on line 20: 0 when line 19 is at most its own
 * line 22 exemption, else blank. Line 20 only lowers AMTI, and a lower AMTI
 * never has a smaller exemption, so line 23 is 0 whatever line 20 holds.
 */
function tentativeMinimumTaxWithAnyLine20(form: Form, info: SchedulePFilingInfo): 0 | undefined {
  if (!deductsRegularNol(form) || !info.filingStatus) return undefined;
  const line19 = numberOrBlank(form["1.line.19_combine_lines_14_through_18"]);
  if (line19 === undefined) return undefined;
  const exemption = exemptionFor(form, info, line19, info.filingStatus);
  return exemption !== undefined && line19 <= exemption ? 0 : undefined;
}

/* Part I line 2: "2½% (.025) of federal Form 1040 or 1040-SR, line 11b" (the form). */
const MEDICAL_AMT_FLOOR_RATE = 0.025;

/*
 * Line 7 refigures FTB 3526 for AMT
 * (ca-540-sched-p-inst-2025::sec::line-7-investment-interest-expense-adjustment::b01):
 * line 2 is "your 2024 AMT disallowed investment interest expense", whenever
 * it is stated, and line 5 leaves out the miscellaneous investment expenses
 * of Schedule CA Part II lines 21 and 25, which "No deduction shall be allowed"
 * for AMT (usc-26-2025::sec::s56::b-1-A, adopted by R&TC 17062; Part I line 5
 * adds them back). Line 8 is the smaller of line 3 and line 6, as the regular
 * form. Line 1's interest from Part I line 4 that is attributable to
 * investment property, and the line 4a–4c refiguring with AMT adjustments, have
 * no facts, so the forms agree there. With a regular carryover and no AMT
 * carryover stated the result is unknown, and lines 14 and 19 wait on line 7.
 */
function amtNetInvestmentIncome(form: Form): number | undefined {
  const line4f = numberOrBlank(form["form-3526.0.line.4f_investment_income"]);
  const line5 = numberOrBlank(form["form-3526.0.line.5_investment_expenses"]);
  if (line4f === undefined || line5 === undefined) return undefined;
  // The regular line 5 took the smaller of the line 21 fees and line 25 (FTB 3526 line 5).
  const fees = atLeast(0, form["schedule-ca.5.page2.job_expenses_21_amount"]);
  const line25 = atLeast(0, form["schedule-ca.5.page2.job_expenses_25_net"]);
  const miscellaneous = Math.min(fees, line25);
  return atLeast(0, line4f - (line5 - miscellaneous));
}

function amtInvestmentInterestDeduction(form: Form, info: SchedulePFilingInfo): number | undefined {
  const line1 = numberOrBlank(form["form-3526.0.line.1_investment_interest_paid"]) ?? 0;
  const regularLine2 =
    numberOrBlank(form["form-3526.0.line.2_disallowed_prior_year_interest"]) ?? 0;
  const line6 = amtNetInvestmentIncome(form);
  if (line6 === undefined) return undefined;
  const amtLine2 = info.caAmtDisallowedInterestCarryover ?? (regularLine2 > 0 ? undefined : 0);
  if (amtLine2 === undefined) return undefined;
  return Math.min(line1 + atLeast(0, amtLine2), line6);
}

/* An add-back line prints only when there is an amount to add back. */
const positiveOrBlank = (value: number | undefined): number | undefined =>
  value !== undefined && value > 0 ? value : undefined;

/*
 * MANUAL EDIT: "If you itemized deductions, go to line 2. If you did not
 * itemize deductions, enter your standard deduction from Form 540, line 18"
 * (the form). Form 540 line 18 is Schedule CA Part II line 30, the larger of
 * the CA standard deduction and the CA itemized deductions, so the return
 * itemizes for California when line 18 is above the standard deduction.
 */
export function itemizesForCalifornia(form: Form, info: SchedulePFilingInfo): boolean | undefined {
  const line18 = numberOrBlank(form["form-540.line.18_deductions"]);
  // Form 540 line 18's standard deduction is the California filing status's (an RDP filing's may differ).
  const status = info.californiaFilingStatus ?? info.filingStatus;
  if (line18 === undefined || !status) return undefined;
  const standard = lookupStandardDeduction("state-ca", 2025, status);
  if (standard === undefined) return undefined;
  return line18 > standard;
}

/*
 * The last filled column (c) among credit rows, read from the bottom up; else
 * the section's opening balance. A gap on a row is the balance's gap: the
 * rows after it cannot know what is left (law audit schedule-p-F6).
 */
function lastTaxBalance(
  form: Form,
  opening: number,
  rows: Array<keyof ScheduleP>,
): number | Unsupported {
  return lastBalance(form, rows) ?? opening;
}

/* The lines line 14 combines. */
const LINES_1_TO_13: Array<keyof ScheduleP> = [
  "0.line.1_standard_deduction",
  "0.line.2_medical_dental_expenses",
  "0.line.3_personal_real_property_taxes",
  "0.line.4_home_mortgage_interest",
  "0.line.5_miscellaneous_itemized_deductions",
  "0.line.6_property_tax_refund",
  "0.line.7_investment_interest_adjustment",
  "0.line.8_post_1986_depreciation",
  "0.line.9_adjusted_gain_loss",
  "0.line.10_iso_cqso",
  "0.line.11_passive_activities_adjustment",
  "0.line.12_estate_trust_beneficiaries",
  "0.line.13_other_adjustments_total",
];

const partI: Bindings = {
  // MANUAL EDIT: "Name or names as shown on Form 540": both spouses on a joint return.
  "0.header.name": (_, info) => {
    if (!info.taxpayerFirstName || !info.taxpayerLastName) return undefined;
    const taxpayer = `${info.taxpayerFirstName} ${info.taxpayerLastName}`;
    const joint = info.filingStatus === "married_filing_jointly";
    return joint && info.spouseFirstName && info.spouseLastName
      ? `${taxpayer} and ${info.spouseFirstName} ${info.spouseLastName}`
      : taxpayer;
  },
  "0.header.ssn": (_, info) => info.taxpayerSSN,
  "0.line.1_standard_deduction": (form, info) => {
    const itemizes = itemizesForCalifornia(form, info);
    if (itemizes === undefined) return undefined;
    return itemizes ? undefined : numberOrBlank(form["form-540.line.18_deductions"]);
  },
  /*
   * The smaller of federal Schedule A line 4 (Schedule CA Part II line 4,
   * column A) or 2½% of federal AGI (Form 540 line 13); no adjustment for
   * federal/California differences
   * (ca-540-sched-p-inst-2025::sec::line-2-medical-and-dental-expenses::b01).
   */
  "0.line.2_medical_dental_expenses": (form, info) => {
    if (itemizesForCalifornia(form, info) !== true) return undefined;
    const scheduleALine4 = numberOrBlank(form["schedule-ca.4.page2.medical_line4_federal"]);
    const federalAgi = numberOrBlank(form["form-540.line.13_federal_agi"]);
    if (scheduleALine4 === undefined || federalAgi === undefined) return undefined;
    const floor = roundDollars(federalAgi * MEDICAL_AMT_FLOOR_RATE);
    return positiveOrBlank(Math.min(scheduleALine4, floor));
  },
  /*
   * Schedule CA Part II lines 5b and 5c, column A, and line 6 (column A minus
   * column B) (ca-540-sched-p-inst-2025::sec::line-3-personal-property-taxes-and-real-property-taxes::b01).
   * The state income tax (line 5a) is not on this line.
   *
   * DECISION (2026-12-01, by the author, schedule-ca-2): the same block says
   * "line 6 (column A minus column B)" and lists "State, local, or foreign
   * real property taxes". Since federal law suspended the deduction, foreign
   * property taxes reach California only on Schedule CA line 6 column C:
   * "Federal law suspended the deduction for foreign property taxes.
   * California law does not conform. Enter the amount on line 6, column C"
   * (ca-540-sched-ca-inst-2025::sec::line-6-other-taxes::b01). The engine
   * follows the list and adds line 6 column C, so the foreign real property
   * tax California deducts is added back for the minimum tax, as IRC
   * 56(b)(1)(A)(ii) does for taxes in 164(a)(1) (usc-26-2025::sec::s56::b-1-A),
   * which R&TC 17062(b)(1) adopts. With no column C amount nothing changes.
   */
  "0.line.3_personal_real_property_taxes": (form, info) => {
    if (itemizesForCalifornia(form, info) !== true) return undefined;
    const taxes = sumOrBlank(
      form["schedule-ca.4.page2.taxes_5b_federal"],
      form["schedule-ca.4.page2.taxes_5c_federal"],
      form["schedule-ca.4.page2.taxes_6_federal"],
      form["schedule-ca.4.page2.taxes_6_additions"],
    );
    if (taxes === undefined) return undefined;
    return positiveOrBlank(
      roundDollars(taxes - sum(form["schedule-ca.4.page2.taxes_6_subtractions"])),
    );
  },
  /*
   * Line 4: home mortgage interest "in which the proceeds were used for
   * purposes other than buying, building, or improving your principal
   * residence or a qualified dwelling that is your second home", part of
   * Schedule CA (540) Part II lines 8a to 8c, columns A plus C
   * (ca-540-sched-p-inst-2025::sec::line-4-certain-interest-on-a-home-mortgage::b01).
   * The use of the loan proceeds is the taxpayer's answer
   * (ca_amt.adjustment.home_mortgage_interest). Line 1 sends a filer who did
   * not itemize past line 5, so the line is blank then.
   */
  "0.line.4_home_mortgage_interest": (form, info) => {
    if (itemizesForCalifornia(form, info) !== true) return undefined;
    return positiveOrBlank(statedAdjustment(info, "homeMortgageInterest"));
  },
  // Schedule CA Part II line 25 (ca-540-sched-p-inst-2025::sec::line-5-miscellaneous-itemized-deductions::b01).
  "0.line.5_miscellaneous_itemized_deductions": (form, info) => {
    if (itemizesForCalifornia(form, info) !== true) return undefined;
    return positiveOrBlank(numberOrBlank(form["schedule-ca.5.page2.job_expenses_25_net"]));
  },
  /*
   * MANUAL EDIT: the difference between the regular FTB 3526 line 8 and the AMT
   * one, "as a negative amount" when the AMT amount is the larger
   * (ca-540-sched-p-inst-2025::sec::line-7-investment-interest-expense-adjustment::b02).
   * The AMT refiguring differs in line 1 (Part I line 4 interest), line 2 (the
   * 2024 AMT disallowed amount) and lines 4a–4c (AMT adjustments) (…::b01); line 2
   * and the investment expenses of line 5 have facts (amtInvestmentInterestDeduction).
   * Without itemizing, "do not enter an adjustment" (…::b02).
   */
  "0.line.7_investment_interest_adjustment": (form, info) => {
    if (itemizesForCalifornia(form, info) !== true) return undefined;
    const regularLine8 = numberOrBlank(form["form-3526.0.line.8_investment_interest_deduction"]);
    const amtLine8 = amtInvestmentInterestDeduction(form, info);
    if (regularLine8 === undefined || amtLine8 === undefined) return undefined;
    return roundDollars(regularLine8 - amtLine8);
  },
  /*
   * The ISO spread: fair market value at exercise over the amount paid, for
   * stock not sold in the year (ca-540-sched-p-inst-2025::sec::line-9-adjusted-gain-or-loss::b02,
   * the run-in "Line 10" heading; same-year sale needs no adjustment, …::b03).
   */
  "0.line.10_iso_cqso": (_, info) =>
    info.isoSharesSoldInYear
      ? unsupported(ISO_SOLD_IN_YEAR_UNSUPPORTED)
      : positiveOrBlank(numberOrBlank(info.isoExerciseSpread)),
  /*
   * "Enter the total on line 13" (ca-540-sched-p-inst-2025::sec::line-13-other-adjustments-and-preferences::b01).
   * The total waits while line 13c waits for its stated amount (installmentSales.ts).
   */
  "0.line.13_other_adjustments_total": (form, info) =>
    info.installmentSalesWaits === true
      ? undefined
      : sumOrBlank(
          form["0.line.13a_circulation_expenditures"],
          form["0.line.13b_depletion"],
          form["0.line.13c_installment_sales"],
          form["0.line.13d_intangible_drilling_costs"],
          form["0.line.13e_long_term_contracts"],
          form["0.line.13f_loss_limitations"],
          form["0.line.13g_mining_costs"],
          form["0.line.13h_patrons_adjustment"],
          form["0.line.13i_pollution_control_facilities"],
          form["0.line.13j_research_experimental"],
          form["0.line.13k_tax_shelter_farm_activities"],
          form["0.line.13l_related_adjustments"],
        ),
  /*
   * "Combine line 1 through line 13" (the form); line 6 prints in parentheses, so
   * it is taken away. A gap on any of them (line 10 for shares sold in the year
   * of exercise) is the total's gap, not a 0 (law audit schedule-p-F5).
   */
  "0.line.14_total_adjustments_preferences": (form, info) => {
    const gap = gapIn(form, ...LINES_1_TO_13);
    if (gap !== undefined) return gap;
    // Line 7 is unknown (not blank) while the return itemizes and FTB 3526 has a deduction.
    const line7Waits =
      itemizesForCalifornia(form, info) === true &&
      numberOrBlank(form["form-3526.0.line.8_investment_interest_deduction"]) !== undefined &&
      form["0.line.7_investment_interest_adjustment"] === undefined;
    if (line7Waits || info.installmentSalesWaits === true) return undefined;
    const refund = numberOrBlank(form["0.line.6_property_tax_refund"]);
    return sumOrBlank(
      form["0.line.1_standard_deduction"],
      form["0.line.2_medical_dental_expenses"],
      form["0.line.3_personal_real_property_taxes"],
      form["0.line.4_home_mortgage_interest"],
      form["0.line.5_miscellaneous_itemized_deductions"],
      refund === undefined ? undefined : -refund,
      form["0.line.7_investment_interest_adjustment"],
      form["0.line.8_post_1986_depreciation"],
      form["0.line.9_adjusted_gain_loss"],
      form["0.line.10_iso_cqso"],
      form["0.line.11_passive_activities_adjustment"],
      form["0.line.12_estate_trust_beneficiaries"],
      form["0.line.13_other_adjustments_total"],
    );
  },
  /*
   * Form 540 line 19; when that is zero, line 17 less line 18 as a negative
   * amount (ca-540-sched-p-inst-2025::sec::line-15-taxable-income::b01).
   */
  "0.line.15_taxable_income": (form) => {
    const taxableIncome = numberOrBlank(form["form-540.line.19_taxable_income"]);
    if (taxableIncome === undefined) return undefined;
    if (taxableIncome > 0) return taxableIncome;
    const caAgi = numberOrBlank(form["form-540.line.17_ca_agi"]);
    const deductions = numberOrBlank(form["form-540.line.18_deductions"]);
    if (caAgi === undefined || deductions === undefined) return undefined;
    return Math.min(0, caAgi - deductions);
  },
  // Schedule CA Part I, Section B, lines 9b1–9b3, column B, "as a positive amount" (the form).
  "0.line.16_nol_deductions": (form) =>
    positiveOrBlank(
      sumOrBlank(
        form["schedule-ca.2.line.b9b1_subtractions"],
        form["schedule-ca.2.line.b9b2_subtractions"],
        form["schedule-ca.2.line.b9b3_subtractions"],
      ),
    ),
  /*
   * MANUAL EDIT: the regular-tax limitation on CA itemized deductions does not
   * apply for AMT; enter line 9 of the Itemized Deductions Worksheet
   * (ca-540-sched-p-inst-2025::sec::line-18-itemized-deductions-limitation::b01).
   * Schedule CA Part II line 29 is line 28 less that worksheet line 9
   * (ca-540-sched-ca-inst-2025::sec::itemized-deductions-worksheet::b01, line 10),
   * so the add-back is line 28 minus line 29: nothing at or under the federal
   * AGI threshold, where line 29 equals line 28.
   */
  "1.line.18_itemized_deductions_limitation": (form, info) => {
    if (itemizesForCalifornia(form, info) !== true) return undefined;
    const line28 = numberOrBlank(form["schedule-ca.5.page2.total_itemized_28"]);
    const line29 = numberOrBlank(form["schedule-ca.5.page2.total_itemized_29"]);
    if (line28 === undefined || line29 === undefined) return undefined;
    return positiveOrBlank(roundDollars(line28 - line29));
  },
  /*
   * "Combine line 14 through line 18" (the form). Line 17 excludes a qualified
   * taxpayer's trade or business income from AMTI
   * (ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01),
   * so it enters as a negative term. Line 18 does too: the form prints it in
   * parentheses, because the limit on itemized deductions "does not apply" for
   * AMT (ca-540-sched-p-inst-2025::sec::line-18-itemized-deductions-limitation::b01),
   * so the amount the regular tax took away comes back off AMTI.
   */
  "1.line.19_combine_lines_14_through_18": (form, info) => {
    const gap = gapIn(
      form,
      "0.line.14_total_adjustments_preferences",
      "0.line.15_taxable_income",
      "0.line.16_nol_deductions",
      "0.line.17_amti_exclusion",
      "1.line.18_itemized_deductions_limitation",
    );
    if (gap !== undefined) return gap;
    // Line 14 waits (an unknown adjustment, or line 13c's amount): so does AMTI.
    const line14 = form["0.line.14_total_adjustments_preferences"];
    const line14Waits =
      itemizesForCalifornia(form, info) === true || info.installmentSalesWaits === true;
    if (line14 === undefined && line14Waits) return undefined;
    const exclusion = numberOrBlank(form["0.line.17_amti_exclusion"]);
    const limitation = numberOrBlank(form["1.line.18_itemized_deductions_limitation"]);
    return sumOrBlank(
      form["0.line.14_total_adjustments_preferences"],
      form["0.line.15_taxable_income"],
      form["0.line.16_nol_deductions"],
      exclusion === undefined ? undefined : -exclusion,
      limitation === undefined ? undefined : -limitation,
    );
  },
  /*
   * "Subtract line 20 from line 19" (the form). Married/RDP filing separately
   * above $479,188: add 25% of the excess, at most $61,830
   * (ca-540-sched-p-inst-2025::sec::line-21-alternative-minimum-taxable-income-amti::b01).
   */
  /*
   * Line 20, Step 3: "the lesser of the NOL carryover from Step 2 or 90% of
   * the amount on line 19"
   * (ca-540-sched-p-inst-2025::sec::step-3-amt-nol-deduction-for-the-current-year::b01),
   * with the stated Step 2 carryover. Only a return that deducts a regular NOL
   * on line 16 this year takes one: with no deduction (none, or the 2024 to
   * 2026 suspension, ::line-20-amt-net-operating-loss-nol-deduction::b01) the
   * line is blank (QUESTIONS.md). Waits while the carryover is not stated.
   */
  "1.line.20_amt_nol_deduction": (form, info) => {
    if (!deductsRegularNol(form)) return undefined;
    const gap = gapIn(form, "1.line.19_combine_lines_14_through_18");
    if (gap !== undefined) return gap;
    const line19 = numberOrBlank(form["1.line.19_combine_lines_14_through_18"]);
    const carryover = info.caAmtNolCarryover;
    if (line19 === undefined || carryover === undefined) return undefined;
    return amtNolDeduction(carryover, line19);
  },
  "1.line.21_alternative_minimum_taxable_income": (form, info) => {
    const gap = gapIn(form, "1.line.19_combine_lines_14_through_18", "1.line.20_amt_nol_deduction");
    if (gap !== undefined) return gap;
    const line19 = numberOrBlank(form["1.line.19_combine_lines_14_through_18"]);
    if (line19 === undefined) return undefined;
    const line20 = numberOrBlank(form["1.line.20_amt_nol_deduction"]);
    if (deductsRegularNol(form) && line20 === undefined) return undefined;
    const amti = line19 - (line20 ?? 0);
    const separate = info.filingStatus === "married_filing_separately";
    if (!separate || amti <= MFS_LINE_21_THRESHOLD) return amti;
    const addition = roundDollars((amti - MFS_LINE_21_THRESHOLD) * MFS_LINE_21_RATE);
    return amti + Math.min(addition, MFS_LINE_21_CAP);
  },
};

const partII: Bindings = {
  /*
   * The Exemption Worksheet (ca-540-sched-p-inst-2025::sec::exemption-worksheet::b01):
   * -0- at the zero point or above, else the exemption less 25% of AMTI over
   * the phase-out start, not below zero. For certain children under age 24,
   * at most earned income plus $9,750
   * (ca-540-sched-p-inst-2025::sec::certain-children-under-age-24::b01; exemptionFor).
   */
  "1.line.22_exemption_amount": (form, info) => {
    const gap = gapIn(form, "1.line.21_alternative_minimum_taxable_income");
    if (gap !== undefined) return gap;
    const amti = numberOrBlank(form["1.line.21_alternative_minimum_taxable_income"]);
    if (amti === undefined || !info.filingStatus) return undefined;
    return exemptionFor(form, info, amti, info.filingStatus);
  },
  // "Subtract line 22 from line 21. If zero or less, enter -0-" (the form; ca-540-sched-p-inst-2025::sec::line-23::b01).
  "1.line.23_amti_less_exemption": (form) => {
    const gap = gapIn(
      form,
      "1.line.21_alternative_minimum_taxable_income",
      "1.line.22_exemption_amount",
    );
    if (gap !== undefined) return gap;
    const amti = numberOrBlank(form["1.line.21_alternative_minimum_taxable_income"]);
    const exemption = numberOrBlank(form["1.line.22_exemption_amount"]);
    if (amti === undefined || exemption === undefined) return undefined;
    return atLeast(0, amti - exemption);
  },
  // "Multiply line 23 by 7.0% (.07)" (the form); -0- with line 23 (ca-540-sched-p-inst-2025::sec::line-23::b01).
  "1.line.24_tentative_minimum_tax": (form, info) => {
    const gap = gapIn(form, "1.line.23_amti_less_exemption");
    if (gap !== undefined) return gap;
    const base = numberOrBlank(form["1.line.23_amti_less_exemption"]);
    if (base === undefined) return tentativeMinimumTaxWithAnyLine20(form, info);
    return base > 0 ? roundDollars(base * TENTATIVE_MINIMUM_TAX_RATE) : 0;
  },
  // "Regular tax before credits from Form 540, line 31" (the form).
  "1.line.25_regular_tax_before_credits": (form) =>
    gapIn(form, "form-540.line.31_tax_amount") ??
    numberOrBlank(form["form-540.line.31_tax_amount"]),
  // "Subtract line 25 from line 24. If zero or less, enter -0-" (the form).
  "1.line.26_alternative_minimum_tax": (form) => {
    const gap = gapIn(
      form,
      "1.line.24_tentative_minimum_tax",
      "1.line.25_regular_tax_before_credits",
    );
    if (gap !== undefined) return gap;
    const tentative = numberOrBlank(form["1.line.24_tentative_minimum_tax"]);
    const regular = numberOrBlank(form["1.line.25_regular_tax_before_credits"]);
    if (tentative === undefined || regular === undefined) return undefined;
    return atLeast(0, tentative - regular);
  },
};

const partIII: Bindings = {
  // "Enter the amount from Form 540, line 35" (the form; ca-540-sched-p-inst-2025::sec::before-you-begin-part-iii::b01).
  "1.part3.1_tax_from_form_540_line_35": (form) =>
    gapIn(form, "form-540.line.35_total_tax_after_credits") ??
    numberOrBlank(form["form-540.line.35_total_tax_after_credits"]),
  // "Enter the tentative minimum tax from Part II, line 24" (the form).
  "1.part3.2_tentative_minimum_tax": (form) =>
    gapIn(form, "1.line.24_tentative_minimum_tax") ??
    numberOrBlank(form["1.line.24_tentative_minimum_tax"]),
  // "Subtract line 2 from line 1. If the amount is zero or less than zero" enter -0- (ca-540-sched-p-inst-2025::sec::section-a-instructions::b01).
  "1.part3.3_excess_tax_offset_by_credits_col_c": (form) => {
    const gap = gapIn(
      form,
      "1.part3.1_tax_from_form_540_line_35",
      "1.part3.2_tentative_minimum_tax",
    );
    if (gap !== undefined) return gap;
    const tax = numberOrBlank(form["1.part3.1_tax_from_form_540_line_35"]);
    const tentative = numberOrBlank(form["1.part3.2_tentative_minimum_tax"]);
    if (tax === undefined || tentative === undefined) return undefined;
    return atLeast(0, tax - tentative);
  },
  /*
   * "If Part III, line 3 is zero, enter the amount from line 1. If line 3 is
   * more than zero, enter the total of line 2 and the last entry in column (c)"
   * (the form). With no Section A credit taken, the last entry is line 3.
   */
  "2.part3.11_tax_balance_col_c": (form) => {
    const gap = gapIn(
      form,
      "1.part3.1_tax_from_form_540_line_35",
      "1.part3.2_tentative_minimum_tax",
      "1.part3.3_excess_tax_offset_by_credits_col_c",
    );
    if (gap !== undefined) return gap;
    const tax = numberOrBlank(form["1.part3.1_tax_from_form_540_line_35"]);
    const tentative = numberOrBlank(form["1.part3.2_tentative_minimum_tax"]);
    const excess = numberOrBlank(form["1.part3.3_excess_tax_offset_by_credits_col_c"]);
    if (tax === undefined || tentative === undefined || excess === undefined) return undefined;
    if (excess === 0) return tax;
    const last = lastTaxBalance(form, excess, [
      "2.part3.10_prior_year_amt_tax_balance_col_c",
      "2.part3.9_tax_balance_col_c",
      "2.part3.8_tax_balance_col_c",
      "2.part3.7_tax_balance_col_c",
      "2.part3.6_tax_balance_col_c",
      "1.part3.5_child_dependent_care_credit_col_c",
      "1.part3.4_prison_inmate_labor_credit_col_c",
    ]);
    return typeof last === "number" ? tentative + last : last;
  },
  // "Enter your alternative minimum tax from Side 2, Part II, line 26" (the form).
  "3.part3.22_alternative_minimum_tax_col_c": (form) =>
    gapIn(form, "1.line.26_alternative_minimum_tax") ??
    numberOrBlank(form["1.line.26_alternative_minimum_tax"]),
  /*
   * "Enter the balance from line 24, column (c)" (the form): the AMT less the
   * Section C carryover credits taken; with none taken, line 22.
   */
  "3.part3.25_adjusted_amt_col_c": (form) => {
    const gap = gapIn(form, "3.part3.22_alternative_minimum_tax_col_c");
    if (gap !== undefined) return gap;
    const amt = numberOrBlank(form["3.part3.22_alternative_minimum_tax_col_c"]);
    if (amt === undefined) return undefined;
    return lastTaxBalance(form, amt, [
      "3.part3.24_commercial_solar_carryover_tax_balance_col_c",
      "3.part3.23_solar_energy_carryover_tax_balance_col_c",
    ]);
  },
};

/* Every line's method; Schedule P (540NR) runs them too (schedule-p-540nr/fromScheduleP.ts). */
export const SCHEDULE_P_BINDINGS: Bindings = {
  ...partI,
  ...statedAdjustmentBindings,
  ...partII,
  ...partIII,
  // The row reads FTB 3507's slots, which the runtime filing info holds.
  ...(prisonLaborCreditRow as Bindings),
  ...childCareCreditRow,
  ...priorYearAmtCreditRow,
  ...sectionB1Bindings,
  ...otherStateCreditRow,
  ...pteCreditRowBindings,
  // The rows read FTB 3801-CR's and FTB 3540's slots, which the runtime filing info holds.
  ...(sectionB2PassiveCreditRows as Bindings),
  ...(sectionA2FilmCreditRows as Bindings),
  ...(sectionCBindings as Bindings),
};

/*
 * Schedule P (540) has no field without a rule. Schedule P (540NR) reads these
 * reasons for the California part of the Part I lines it prorates
 * (californiaPart.ts); the name is the one it imports.
 */
export const SCHEDULE_P_UNSUPPORTED = CALIFORNIA_PART_UNSUPPORTED;

export function register(): void {
  defineForm<ScheduleP, SchedulePFilingInfo>("schedule-p", {
    bindings: withRdpPartnerGaps("schedule-p", SCHEDULE_P_BINDINGS),
    unsupported: {},
  });
}
