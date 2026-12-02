/*
 * Schedule P (540) Part I lines 6, 8, 9, 11, 12, 13a to 13l and 17: the
 * adjustments the taxpayer figures from records the engine does not hold and
 * states (facts/kinds/caAmtAdjustments.ts). Each line prints the stated
 * amount; an unstated adjustment, or one of 0, leaves the line blank (no
 * entry). Line 4 and line 20 are in bindings.ts: line 4 is an itemizer's
 * line, and line 20 reads line 16 and line 19.
 *
 * A qualified taxpayer leaves out the adjustments of a trade or business
 * ("In Part I, do not include any positive or negative adjustments or
 * preference items attributable to any trade or business",
 * ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b04);
 * the stated amounts are taken as already figured that way.
 */

import type { BindingFn } from "../../../defineForm.js";
import type { CaAmtAdjustmentName } from "../../../facts/index.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { amtiExclusion } from "./lines.js";
import type { ScheduleP } from "./types.js";

type Bindings = Partial<{ [K in keyof ScheduleP]: BindingFn<ScheduleP, SchedulePFilingInfo, K> }>;

/* A stated adjustment as its line prints it: blank when unstated or 0. */
export const statedAdjustment = (info: SchedulePFilingInfo, name: CaAmtAdjustmentName) => {
  const amount = info.caAmtAdjustments?.[name];
  return amount === undefined || amount === 0 ? undefined : amount;
};

const stated =
  (name: CaAmtAdjustmentName) =>
  (_: unknown, info: SchedulePFilingInfo): number | undefined =>
    statedAdjustment(info, name);

/* Lines 13a to 13l, each the stated amount (ca-540-sched-p-inst-2025::sec::line-13-other-adjustments-and-preferences::b01). */
const LINE_13_ITEMS: Array<[keyof ScheduleP, CaAmtAdjustmentName]> = [
  // ca-540-sched-p-inst-2025::sec::line-13a-circulation-expenditures::b01
  ["0.line.13a_circulation_expenditures", "circulationExpenditures"],
  // ::line-13b-depletion::b01
  ["0.line.13b_depletion", "depletion"],
  // ::line-13c-installment-sales::b01
  ["0.line.13c_installment_sales", "installmentSales"],
  // ::line-13d-intangible-drilling-costs-idcs::b01
  ["0.line.13d_intangible_drilling_costs", "intangibleDrillingCosts"],
  // ::line-13e-long-term-contracts::b02
  ["0.line.13e_long_term_contracts", "longTermContracts"],
  // ::line-13f-loss-limitations::b01
  ["0.line.13f_loss_limitations", "lossLimitations"],
  // ::line-13g-mining-costs::b01
  ["0.line.13g_mining_costs", "miningCosts"],
  // ::line-13h-patron-s-adjustment::b01
  ["0.line.13h_patrons_adjustment", "patronsAdjustment"],
  // ::line-13i-pollution-control-facilities::b01
  ["0.line.13i_pollution_control_facilities", "pollutionControlFacilities"],
  // ::line-13j-research-and-experimental-costs::b01
  ["0.line.13j_research_experimental", "researchAndExperimental"],
  // ::line-13k-tax-shelter-farm-activities::b02
  ["0.line.13k_tax_shelter_farm_activities", "taxShelterFarmActivities"],
  // ::line-13l-related-adjustments::b01
  ["0.line.13l_related_adjustments", "relatedAdjustments"],
];

export const statedAdjustmentBindings: Bindings = {
  /*
   * Line 6: "Enter on this line any refund of taxes" described in line 3,
   * attributable to and deducted in a year after 1986
   * (ca-540-sched-p-inst-2025::sec::line-6-refund-of-personal-property-taxes-and-real-property-taxes::b01).
   * It prints inside the parentheses, so line 14 takes it away. Line 1 sends a
   * filer who did not itemize to line 6 too, so it applies either way.
   */
  "0.line.6_property_tax_refund": stated("propertyTaxRefund"),
  /*
   * Line 8: "Enter on line 8 the difference between depreciation for regular
   * tax and depreciation for AMT", negative when AMT depreciation is larger
   * (ca-540-sched-p-inst-2025::sec::property-placed-in-service-after-1998::b02).
   */
  "0.line.8_post_1986_depreciation": stated("postDepreciation"),
  // Line 9: Step 3, the AMT gain or loss less the regular one (ca-540-sched-p-inst-2025::sec::line-9-adjusted-gain-or-loss::b02).
  "0.line.9_adjusted_gain_loss": stated("adjustedGainOrLoss"),
  // Line 11: the AMT passive activity income or loss less the regular one (ca-540-sched-p-inst-2025::sec::line-11-passive-activities-adjustment::b01).
  "0.line.11_passive_activities_adjustment": stated("passiveActivities"),
  // Line 12: "Enter the amount from Schedule K-1 (541), line 12a" (the form).
  "0.line.12_estate_trust_beneficiaries": stated("estateOrTrustBeneficiary"),
  ...Object.fromEntries(LINE_13_ITEMS.map(([field, name]) => [field, stated(name)])),
  /*
   * Line 17: a qualified taxpayer (aggregate gross receipts under $1,000,000)
   * enters the taxable trade or business income, 0 when zero or less
   * (ca-540-sched-p-inst-2025::sec::line-17-amti-exclusion::b01). Blank with
   * no trade or business stated, or receipts of $1,000,000 or more.
   */
  "0.line.17_amti_exclusion": (_, info) => {
    const fact = info.caAmtiExclusion;
    if (fact === undefined) return undefined;
    return amtiExclusion(fact.aggregateGrossReceipts, fact.businessTaxableIncome);
  },
};
