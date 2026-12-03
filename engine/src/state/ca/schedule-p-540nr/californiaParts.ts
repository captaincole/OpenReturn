/*
 * Schedule P (540NR) Part II lines 27, 29b, 29c, 29e to 29r and 31: the
 * California part of a Part I line. Part I holds each amount for all income
 * (Schedule P (540)'s rules, from the stated adjustments of
 * facts/kinds/caAmtAdjustments.ts). Its California part is the taxpayer's
 * answer (facts/kinds/caAmtCaliforniaAmounts.ts), as line 29d's ISO spread is:
 * "Enter on line 29a through line 29r the amounts that relate to income and
 * deductions shown on Schedule CA (540NR), Part II, column E"
 * (ca-540nr-sched-p-inst-2025::sec::line-29-adjustments-and-preferences::b01).
 *
 * A line whose Part I line is blank is blank. A Part I amount with no stated
 * California part waits (the resolver lists the answer), and so do the lines
 * that add it (lines 28 to 45). A stated 0 is no entry.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { CaAmtCaliforniaAdjustmentName } from "../../../facts/index.js";
import { numberOrBlank, roundDollars, sum } from "../../../money.js";
import type { ScheduleP540NRFilingInfo } from "./filingInfo.js";
import type { Bind } from "./fromScheduleP.js";
import { californiaAmtiExclusion, californiaAmtNolDeduction } from "./lines.js";
import type { ScheduleP540NR } from "./types.js";

type Form = FormAccessor<ScheduleP540NR>;
type Info = ScheduleP540NRFilingInfo;

/*
 * Line 29's items and the Part I line each repeats: "Follow the instructions
 * for Part I, line 7 through line 13l" (::line-29-adjustments-and-preferences::b01).
 * Lines 29a (Part I line 7) and 29d (line 10) are in partII.ts.
 */
export const LINE_29_CALIFORNIA_PARTS: ReadonlyArray<
  readonly [keyof ScheduleP540NR, keyof ScheduleP540NR, CaAmtCaliforniaAdjustmentName]
> = [
  ["1.line.29b_post_1986_depreciation", "0.line.8_post_1986_depreciation", "postDepreciation"],
  ["1.line.29c_adjusted_gain_loss", "0.line.9_adjusted_gain_loss", "adjustedGainOrLoss"],
  ["1.line.29e_passive_activities", "0.line.11_passive_activities_adjustment", "passiveActivities"],
  [
    "1.line.29f_estate_trust_beneficiaries",
    "0.line.12_estate_trust_beneficiaries",
    "estateOrTrustBeneficiary",
  ],
  [
    "1.line.29g_circulation_expenditures",
    "0.line.13a_circulation_expenditures",
    "circulationExpenditures",
  ],
  ["1.line.29h_depletion", "0.line.13b_depletion", "depletion"],
  ["1.line.29i_installment_sales", "0.line.13c_installment_sales", "installmentSales"],
  [
    "1.line.29j_intangible_drilling_costs",
    "0.line.13d_intangible_drilling_costs",
    "intangibleDrillingCosts",
  ],
  ["1.line.29k_long_term_contracts", "0.line.13e_long_term_contracts", "longTermContracts"],
  ["1.line.29l_loss_limitations", "0.line.13f_loss_limitations", "lossLimitations"],
  ["1.line.29m_mining_costs", "0.line.13g_mining_costs", "miningCosts"],
  ["1.line.29n_patrons_adjustment", "0.line.13h_patrons_adjustment", "patronsAdjustment"],
  [
    "1.line.29o_pollution_control_facilities",
    "0.line.13i_pollution_control_facilities",
    "pollutionControlFacilities",
  ],
  [
    "1.line.29p_research_experimental",
    "0.line.13j_research_experimental",
    "researchAndExperimental",
  ],
  [
    "1.line.29q_tax_shelter_farm_activities",
    "0.line.13k_tax_shelter_farm_activities",
    "taxShelterFarmActivities",
  ],
  ["1.line.29r_related_adjustments", "0.line.13l_related_adjustments", "relatedAdjustments"],
];

const hasAmount = (form: Form, field: keyof ScheduleP540NR) =>
  numberOrBlank(form[field]) !== undefined;

/* One line 29 item: the stated California part of its Part I line, blank when that line is. */
const californiaPartOf =
  (partI: keyof ScheduleP540NR, name: CaAmtCaliforniaAdjustmentName): Bind =>
  (form, info) => {
    if (!hasAmount(form, partI)) return undefined;
    const stated = info.caAmtCaliforniaParts?.[name];
    return stated === undefined || stated === 0 ? undefined : roundDollars(stated);
  };

/* Part I line 17 holds an exclusion (a qualified taxpayer): line 27 takes its California part. */
const takesExclusion = (form: Form) => hasAmount(form, "0.line.17_amti_exclusion");

/*
 * Line 27: "If you are a qualified taxpayer (see General Information G), enter
 * your trade or business income attributable to both of the following: (1)
 * California sources for any part of the year you were a nonresident, and (2)
 * your income from all sources for any part of the year you were a resident
 * ... If zero or less, enter -0-" (ca-540nr-sched-p-inst-2025::sec::line-27-amti-exclusion::b01).
 * A qualified taxpayer is one with a Part I line 17 (Schedule P (540)'s rule).
 */
const line27: Bind = (form, info) => {
  if (!takesExclusion(form)) return undefined;
  const stated = info.caAmtiExclusionCaliforniaIncome;
  return stated === undefined ? undefined : californiaAmtiExclusion(roundDollars(stated));
};

/*
 * Line 31: "Follow the instructions for Part I, line 20. Enter the AMT NOL
 * from California sources on Part II, line 31, but not more than 90% of the
 * amount on Part II, line 30"
 * (ca-540nr-sched-p-inst-2025::sec::line-31-california-amt-net-operating-loss-nol-deduction::b01).
 * Part I line 20 applies to a return that deducts a regular NOL on Part I
 * line 16 (Schedule P (540)'s rule). This line applies to it too, and to a
 * return whose line 26 adds back a California NOL deduction (Schedule CA
 * (540NR) column E): line 30 then holds the California NOL, and line 31 takes
 * the AMT NOL from California sources in its place (law audit
 * schedule-p-540nr-F17).
 */
const deductsNol = (form: Form) =>
  sum(form["0.line.16_nol_deductions"]) > 0 || sum(form["1.line.26_nol_adjustment"]) > 0;

const line31: Bind = (form, info) => {
  if (!deductsNol(form)) return undefined;
  const line30 = numberOrBlank(form["1.line.30_combine_lines_28_and_29"]);
  const stated = info.caAmtNolCaliforniaCarryover;
  if (line30 === undefined || stated === undefined) return undefined;
  return californiaAmtNolDeduction(roundDollars(stated), line30);
};

export const CALIFORNIA_PART_BINDINGS: Readonly<Record<string, Bind>> = {
  "1.line.27_amti_exclusion": line27,
  ...Object.fromEntries(
    LINE_29_CALIFORNIA_PARTS.map(([field, partI, name]) => [field, californiaPartOf(partI, name)]),
  ),
  "1.line.31_california_amt_nol_deduction": line31,
};

/* Line 28 waits on line 27: a qualified taxpayer with no stated California part. */
export const line27Waits = (form: Form, info: Info) =>
  takesExclusion(form) && info.caAmtiExclusionCaliforniaIncome === undefined;

/* Line 29 waits on an item: a Part I amount with no stated California part. */
export const line29ItemWaits = (form: Form, info: Info) =>
  LINE_29_CALIFORNIA_PARTS.some(
    ([, partI, name]) => hasAmount(form, partI) && info.caAmtCaliforniaParts?.[name] === undefined,
  );

/* Line 32 waits on line 31: an NOL deduction and no line 31 yet. */
export const line31Waits = (form: Form) =>
  deductsNol(form) && !hasAmount(form, "1.line.31_california_amt_nol_deduction");
