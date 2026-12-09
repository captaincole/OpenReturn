/*
 * Whether the EIC is still possible from facts alone: the one test Schedule
 * EIC's must-file and the line 27a questions share. Resolvers cannot read form
 * lines, so each test uses a lower bound from facts, and a bound that cannot
 * be figured keeps the EIC possible. Each bound adds the lines as the form
 * rounds them (each line to the dollar, then added), so it is never above
 * the line it bounds. A lower bound errs toward filing and
 * asking: it can ask a filer whom line 27a then stops, but it does not miss one
 * the steps would credit. Line 27a itself reads the lines (credit.ts).
 */

import {
  ADJUSTMENT_KEYS,
  CAPITAL_LOSS_CARRYOVER_KEYS,
  FEDERAL_RETURN_KEYS,
  HSA_COVERAGE_KEYS,
  RENTAL_KEYS,
  businessesOnReturn,
  farmsOnReturn,
  getDisasterRetirementFacts,
  getSelfEmployedHealthPlanFacts,
  hasDistributionCode,
  hsaKeysFor,
  readRentalFacts,
  readTraditionalIraFact,
  rentalsOnReturn,
  type RentalFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { resolveScheduleBInfo } from "../../filingInfoResolvers.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { factsInCategory, filingStatusOf, num, type ResolverInputs } from "../../resolverInputs.js";
import { resolveRetirementSlots, retirementRows } from "../1040/retirementSlots.js";
import { documentTaxExemptInterest } from "../1040/taxExemptInterest.js";
import { w2WagesForLine1a } from "../1040/wageLines.js";
import { resolve2106Info } from "../2106/resolveInfo.js";
import { hasBenefits as hasDependentCareBenefits } from "../2441/lines.js";
import { resolve2441Info } from "../2441/resolveInfo.js";
import { resolve3903Info } from "../3903/resolveInfo.js";
import { resolve4137Info } from "../4137/resolveInfo.js";
import { largestSavingsBondExclusion, savingsBondExclusionScope } from "../8815/resolveInfo.js";
import { resolve8839Info } from "../8839/resolveInfo.js";
import { resolve8889Info } from "../8889/resolveInfo.js";
import { resolve8919Info } from "../8919/resolveInfo.js";
import { passThroughLossFloor } from "../passThrough/items.js";
import { booleanFact, isPassiveActivity, spousePropertiesOnReturn } from "../rentals/passive.js";
import { earlyWithdrawalPenalty } from "../schedule-1/adjustments.js";
import { SECTION_501C18D_CODE } from "../schedule-1/answers.js";
import { resolveSchedule8812Info } from "../schedule-8812/resolveInfo.js";
import type { PayerAmount } from "../schedule-b/filingInfo.js";
import { netProfit, tentativeProfit } from "../schedule-c/lines.js";
import { netIncomeOrLoss } from "../schedule-e/lines.js";
import {
  farmNetProfitAmount,
  profitBeforeLossRules as farmProfitBeforeLossRules,
} from "../schedule-f/lines.js";
import { INVESTMENT_INCOME_LIMIT } from "./credit.js";
import { eicIncomeLimit } from "./limits.js";
import { incomeMayBeNonpassive, mixesRentsAndRoyalties } from "./worksheet1.js";

// Schedule D line 21: a net capital loss enters line 7a as at most $3,000 ($1,500 MFS).
const CAPITAL_LOSS_LIMIT = 3_000;
const CAPITAL_LOSS_LIMIT_MFS = 1_500;

/*
 * The least each business adds to earned income and AGI: Schedule C line 31
 * is at least line 29 when line 29 is a loss (line 30 by the simplified method
 * is 0 then, and the at-risk and passive rules can only shrink this year's
 * loss), and a profit counts as 0 (it is more than the half of SE tax it
 * brings). Suspended passive losses freed on a disposition and at-risk
 * carryovers could lower line 31 further; no fact records them and the
 * engine's line 31 leaves them out, so the bound holds for the line it fills. Worksheet
 * B lines 1e and 2c go below 0 only through these losses
 * (irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b01, ::b02).
 * Undefined while line 29 is unknown (cost of goods sold is not modeled), or a
 * business fact is malformed: then the loss has no bound.
 */
function businessFloor(inputs: ResolverInputs, joint: boolean): number | undefined {
  const { businesses, malformedKeys } = businessesOnReturn(inputs.facts, joint);
  if (malformedKeys.length > 0) return undefined;
  const lines29 = businesses.map((business) => tentativeProfit(business.value));
  if (lines29.some((line29) => line29 === undefined)) return undefined;
  const farms = farmLines(inputs, joint);
  if (farms === undefined) return undefined;
  return sum(
    ...lines29.map((line29) => Math.min(0, line29!)),
    ...farms.map(({ before }) => Math.min(0, before)),
  );
}

/*
 * MANUAL EDIT: each farm's line 9 less line 33 (before the at-risk rules, which
 * can only shrink a loss) and its line 34 where the engine figures it: Worksheet
 * B line 2a takes Schedule F line 34 (irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b02).
 * Undefined while a farm's lines wait, or a farm fact is malformed.
 */
function farmLines(
  inputs: ResolverInputs,
  joint: boolean,
): Array<{ before: number; line34: number | undefined }> | undefined {
  const { farms, malformedKeys } = farmsOnReturn(inputs.facts, joint);
  if (malformedKeys.length > 0) return undefined;
  const lines = farms.map(({ value }) => ({
    before: farmProfitBeforeLossRules(value),
    line34: farmNetProfitAmount(value),
  }));
  if (lines.some(({ before }) => before === undefined)) return undefined;
  return lines.map(({ before, line34 }) => ({ before: before!, line34 }));
}

/*
 * Schedule SE: the deduction for half of self-employment tax (Schedule 1 line
 * 15) is at most half of 15.3% of 92.35% of a profit, so line 31 less it is at
 * least this share of the profit, before rounding.
 */
const PROFIT_AFTER_HALF_SE_TAX = 1 - (0.153 * 0.9235) / 2;

/*
 * Schedule SE rounds lines 4a, 10, 11 and 13 to whole dollars. Together they
 * can raise half of SE tax by about $1.04 over the exact share (0.5 × 15.3% on
 * line 4a, 0.5 on each of lines 10 and 11, halved, then 0.5 on line 13). Each
 * profit takes off $2 more, so the bound stays below the real amount.
 */
const SE_ROUNDING_ALLOWANCE = 2;

/*
 * The least each business adds to AGI: a loss as businessFloor counts it, and a
 * profit (line 31, where the engine figures it) less the most its half of SE
 * tax can be. A business whose line 31 the engine leaves blank counts its
 * line 29 loss, or 0.
 */
function businessIncomeFloor(inputs: ResolverInputs, joint: boolean): number | undefined {
  const { businesses, malformedKeys } = businessesOnReturn(inputs.facts, joint);
  if (malformedKeys.length > 0) return undefined;
  const onReturn = businesses.map((business) => business.value);
  const lines29 = onReturn.map((business) => tentativeProfit(business));
  if (lines29.some((line29) => line29 === undefined)) return undefined;
  const farms = farmLines(inputs, joint);
  if (farms === undefined) return undefined;
  const least = (profit: number | undefined, tentative: number) =>
    profit !== undefined && profit > 0
      ? profit * PROFIT_AFTER_HALF_SE_TAX - SE_ROUNDING_ALLOWANCE
      : Math.min(0, profit ?? tentative);
  return sum(
    ...onReturn.map((business, index) => least(netProfit(business, onReturn), lines29[index]!)),
    ...farms.map(({ before, line34 }) => least(line34, before)),
  );
}

/*
 * The most the stated Schedule 1 Part II answers can take off AGI: lines 16,
 * 17 (self-employed health insurance premiums), 18 (early withdrawal penalty),
 * 19a, 24a–24i (facts/kinds/adjustments.ts), 24f from W-2 box 12 code H, and
 * line 20, at most the traditional IRA contributions.
 */
function statedAdjustmentsCeiling(inputs: ResolverInputs): number {
  const amounts = Object.values(ADJUSTMENT_KEYS).map((key) => num(inputs, key));
  const contributions = (["taxpayer", "spouse"] as const).map(
    (owner) => readTraditionalIraFact(inputs.factByKey, owner)?.contributions,
  );
  const seHealth = getSelfEmployedHealthPlanFacts(inputs.facts).flatMap(({ value }) => [
    value.healthPremiums,
    ...(value.longTermCare ?? []).map((entry) => entry.premiumsPaid),
  ]);
  const earlyPenalty = roundDollars(earlyWithdrawalPenalty(inputs)) ?? 0;
  const codeH = factsInCategory(inputs, "wages").flatMap((row) =>
    ((row.value as W2FactValue)?.box12 ?? [])
      .filter((entry) => entry.code === SECTION_501C18D_CODE)
      .map((entry) => entry.amount),
  );
  return sum(...amounts, ...contributions, ...seHealth, earlyPenalty, ...codeH);
}

/*
 * A payer line's least amount (1040 line 2b or 3b): the payers' total rounded,
 * or with Schedule B under the sum_rounded_rows style, the rounded rows added
 * (payerTotal in schedule-b/bindings.ts). The smaller holds either way.
 */
function payerLineFloor(payers: PayerAmount[]): number {
  const roundedTotal = roundDollars(sum(...payers.map((payer) => payer.amount)));
  const roundedRows = sum(...payers.map((payer) => roundDollars(payer.amount)));
  return Math.min(roundedTotal, roundedRows);
}

/* Lines 1a, 2a, 2b and 3b as the form rounds them, at their least. */
function incomeLines(inputs: ResolverInputs) {
  const { interestPayers, dividendPayers } = resolveScheduleBInfo(inputs);
  return {
    line1a: roundDollars(w2WagesForLine1a(inputs) ?? 0),
    line2a: roundDollars(documentTaxExemptInterest(inputs) ?? 0),
    line2b:
      payerLineFloor(interestPayers ?? []) -
      largestSavingsBondExclusion(savingsBondExclusionScope(inputs)),
    line3b: payerLineFloor(dividendPayers ?? []),
  };
}

/*
 * Step 2's investment income (lines 2a + 2b + 3b + 7a, a loss on 7a as 0) is
 * at least lines 2a, 2b and 3b. Line 2b subtracts Schedule B line 3, which is
 * at most Form 8815 line 6 (largestSavingsBondExclusion). Pub. 596 Worksheet 1 line 14 adds lines 10 and
 * 13, each at least 0, to the same lines (worksheet1.ts).
 */
export function investmentIncomeFloor(inputs: ResolverInputs): number {
  const { line2a, line2b, line3b } = incomeLines(inputs);
  return sum(line2a, line2b, line3b);
}

/* Line 7a's least amount: 0 with no sale and no carryover, else the Schedule D line 21 limit. */
function capitalFloor(inputs: ResolverInputs): number {
  const carryover = Object.values(CAPITAL_LOSS_CARRYOVER_KEYS).some(
    (key) => (num(inputs, key) ?? 0) > 0,
  );
  if (inputs.trades.factKeys.length === 0 && !carryover) return 0;
  const separate = filingStatusOf(inputs) === "married_filing_separately";
  return -(separate ? CAPITAL_LOSS_LIMIT_MFS : CAPITAL_LOSS_LIMIT);
}

/*
 * Form 8889 line 13, the HSA deduction (Schedule 1 line 13), is at most the
 * taxpayer's own contributions (line 2, rounded). Undefined while the form may
 * file and the contributions are not known.
 */
function hsaDeductionCeiling(inputs: ResolverInputs): number | undefined {
  const own = num(inputs, HSA_COVERAGE_KEYS.ownContributions);
  if (own !== undefined) return roundDollars(own);
  return resolve8889Info(inputs).mustFile?.["form-8889"]?.value === false ? 0 : undefined;
}

/* Line 21 waits on a real estate property's personal-use days unless they are 0 (schedule-e/lines.ts). */
const personalUseOpen = (value: RentalFactValue) =>
  value.propertyType !== "royalties" && value.personalUseDays !== 0;

/*
 * Schedule 1 line 5's least amount from Part I: Schedule E line 26 (agiFloor
 * adds the K-1s of Part II). Each property adds at least its line 21
 * loss (a profit counts as 0) less its prior-year unallowed loss, the most
 * Form 8582 can free with it; the at-risk and passive rules only shrink a loss.
 * Every property counts, a spouse's on a separate return too: a share of a
 * loss is no lower than the whole. Undefined while a rental fact is malformed
 * or a line 21 waits on personal-use days: then the loss has no bound.
 */
function rentalFloor(inputs: ResolverInputs): number | undefined {
  const { properties, malformedKeys } = readRentalFacts(inputs.facts);
  if (malformedKeys.length > 0) return undefined;
  if (properties.some(({ value }) => personalUseOpen(value))) return undefined;
  return sum(
    ...properties.map(
      ({ value }) =>
        Math.min(0, netIncomeOrLoss(value) ?? 0) - roundDollars(value.priorYearUnallowedLoss ?? 0),
    ),
  );
}

/*
 * Lines 4b and 5b at their least: taxable IRA and pension distributions that
 * neither Form 8915-F, Form 8606, an HSA funding distribution nor a QCD can
 * lower. Always at least 0 so it never inflates the lower bound.
 */
function retirementIncomeFloor(inputs: ResolverInputs): number {
  if (getDisasterRetirementFacts(inputs.facts).length > 0) return 0;
  const slots = resolveRetirementSlots(inputs).slots;
  const hsaFunding =
    (num(inputs, hsaKeysFor("taxpayer").fundingDistribution) ?? 0) > 0 ||
    (num(inputs, hsaKeysFor("spouse").fundingDistribution) ?? 0) > 0;
  const ira = slots.iraDistributions;
  const qcd = sum(
    num(inputs, FEDERAL_RETURN_KEYS.qcdTaxpayer),
    num(inputs, FEDERAL_RETURN_KEYS.qcdSpouse),
  );
  const qcdCoded = retirementRows(inputs).some((row) => hasDistributionCode(row, ["Y"]));
  const line4b =
    ira?.taxable !== undefined && ira.form8606Filers === 0 && !hsaFunding && !qcdCoded
      ? atLeast(0, roundDollars(ira.taxable) - roundDollars(qcd))
      : 0;
  const pension = slots.pensionDistributions;
  const line5b =
    slots.pensionDistributionsGap === undefined &&
    pension?.taxableGap === undefined &&
    pension?.taxable !== undefined
      ? atLeast(0, roundDollars(pension.taxable))
      : 0;
  return sum(line4b, line5b);
}

/*
 * Line 11b's least amount: W-2 box 1 (line 1a), the taxable interest and
 * ordinary dividends (lines 2b and 3b), taxable retirement distributions
 * (lines 4b and 5b), line 7a's least, each business's
 * least and the rentals' least (Schedule 1 line 5), less the most the
 * adjustments can be. Other income only adds, and is left out. Of Schedule 1
 * Part II the engine fills line 13 (HSA), line 15 (half of SE tax, taken off
 * each profit in businessIncomeFloor) and the stated lines 16, 19a, 20 and
 * 24a–24i (statedAdjustmentsCeiling); a new adjustment line, or an income line
 * that can be negative, must be counted here, or this bound is no longer a
 * lower bound.
 */
export function agiFloor(inputs: ResolverInputs, joint: boolean): number | undefined {
  const businesses = businessIncomeFloor(inputs, joint);
  const rentals = rentalFloor(inputs);
  const hsa = hsaDeductionCeiling(inputs);
  if (businesses === undefined || rentals === undefined || hsa === undefined) return undefined;
  const { line1a, line2b, line3b } = incomeLines(inputs);
  const adjustments = statedAdjustmentsCeiling(inputs);
  // MANUAL EDIT: a K-1's losses, deductions and carried losses, as if all were allowed (passThrough/items.ts).
  const k1s = passThroughLossFloor(inputs.facts);
  return sum(
    line1a,
    line2b,
    line3b,
    retirementIncomeFloor(inputs),
    capitalFloor(inputs),
    businesses,
    rentals,
    k1s,
    -hsa,
    -adjustments,
  );
}

/*
 * A Schedule E property with royalties and rents, or a passive rental whose
 * income may be nonpassive, makes Worksheet 1 a gap that no answer settles
 * (worksheet1.ts): line 27a reports it, and nothing is asked. A self-rental is
 * no gap: its net income is left out, and income over a prior-year loss waits
 * while Schedule E asks for the property again.
 */
function worksheet1Gap(inputs: ResolverInputs): boolean {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const { properties } = rentalsOnReturn(inputs.facts, joint);
  const professional = booleanFact(inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional));
  return properties.some(
    ({ value }) =>
      mixesRentsAndRoyalties(value) ||
      incomeMayBeNonpassive(value, isPassiveActivity(value, professional), netIncomeOrLoss(value)),
  );
}

/*
 * Earned income sources on Form 1040 line 1z beyond regular W-2 box 1 wages
 * (income.ts lines 1a excess reimbursement and 1c, 1e–1h): Form 2106 excess
 * reimbursement, Form 4137 unreported tips, Form 2441 dependent care benefits,
 * Form 8839 employer adoption benefits, Form 8919 uncollected wages, and line
 * 1h (disability pensions, corrective distributions, excess deferrals, Form
 * 3903 moving reimbursement excess). Checked only when line 1a <= 0 so the
 * agiFloor lower bound is not inflated.
 */
function hasOtherLine1zEarnedIncome(inputs: ResolverInputs): boolean {
  const form2106 = resolve2106Info(inputs);
  if (
    (form2106.form2106Totals?.excessReimbursement ?? 0) > 0 ||
    form2106.form2106TotalsGap !== undefined ||
    (form2106.missingInputs?.["form-2106"]?.length ?? 0) > 0
  ) {
    return true;
  }
  const form4137 = resolve4137Info(inputs);
  if (
    (form4137.tipIncomeNotOnLine1a ?? 0) > 0 ||
    (form4137.missingInputs?.["form-4137"]?.length ?? 0) > 0
  ) {
    return true;
  }
  if (hasDependentCareBenefits(resolve2441Info(inputs))) return true;
  const form8839 = resolve8839Info(inputs);
  if (
    form8839.mustFile?.["form-8839"]?.value === true &&
    (form8839.adoptionPartIII !== "skipped" || form8839.adoptionPartIIIGap !== undefined)
  ) {
    return true;
  }
  const form8919 = resolve8919Info(inputs);
  if (
    (form8919.uncollectedWagesTotal ?? 0) > 0 ||
    (form8919.missingInputs?.["form-8919"]?.length ?? 0) > 0
  ) {
    return true;
  }
  const retirement = resolveRetirementSlots(inputs).slots;
  if (
    (retirement.disabilityPensionWages ?? 0) > 0 ||
    (retirement.correctiveDistributionWages ?? 0) > 0 ||
    (retirement.excessDeferralWages ?? 0) > 0 ||
    retirement.line1hWaits === true ||
    retirement.line1hGap !== undefined
  ) {
    return true;
  }
  const form3903 = resolve3903Info(inputs);
  return (
    (form3903.movingReimbursementExcess ?? 0) > 0 ||
    form3903.movingTotalsGap !== undefined ||
    (form3903.missingInputs?.["form-3903"]?.length ?? 0) > 0
  );
}

/*
 * The EIC is still possible for this many children with valid SSNs unless the
 * facts show a step stops it:
 * - no line 1z earned income, no combat pay (W-2 box 12 code Q, which line 27a
 *   reports as a gap) and no business: earned income is 0 (Worksheet A line 2
 *   or Worksheet B line 4b);
 * - Step 1, question 1: line 11b at or above the limit
 *   (irs-1040-inst-2025::sec::all-filers::b01);
 * - Step 2: investment income over $11,950, or a Worksheet 1 gap;
 * - Step 5 or Worksheet B line 5: earned income (at least the wages plus each
 *   business's least) at or above the limit
 *   (irs-1040-inst-2025::sec::no-continue-7::b01, ::bworksheet-2025-eic-line-27a::b03).
 *   Schedule E is not earned income: Step 5 starts from line 1z
 *   (irs-1040-inst-2025::sec::step-5::b01) and Worksheet B adds only
 *   self-employment (::bworksheet-2025-eic-line-27a::b01, ::b02).
 */
export function eicMayApply(inputs: ResolverInputs, children: number): boolean {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const { line1a } = incomeLines(inputs);
  const { businesses, malformedKeys } = businessesOnReturn(inputs.facts, joint);
  const combatPay = resolveSchedule8812Info(inputs).w2NontaxableCombatPay !== undefined;
  const farms = farmsOnReturn(inputs.facts, joint);
  const noBusiness =
    businesses.length === 0 &&
    malformedKeys.length === 0 &&
    farms.farms.length === 0 &&
    farms.malformedKeys.length === 0;
  if (line1a <= 0 && !combatPay && noBusiness && !hasOtherLine1zEarnedIncome(inputs)) return false;
  const limit = eicIncomeLimit(children, joint);
  const agi = agiFloor(inputs, joint);
  if (agi !== undefined && agi >= limit) return false;
  if (investmentIncomeFloor(inputs) > INVESTMENT_INCOME_LIMIT) return false;
  if (worksheet1Gap(inputs)) return false;
  const businessLeast = businessFloor(inputs, joint);
  return businessLeast === undefined || line1a + businessLeast < limit;
}
