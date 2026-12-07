/*
 * Column (b) of the Part I CBIS row: each cannabis business's deductions, from
 * the same Schedule C and Schedule F arithmetic the federal forms use, in
 * California amounts (ca-4197-inst-2025::sec::column-a::b02).
 *
 * The engine applies no IRC 280E disallowance to Schedule C (QUESTIONS.md,
 * "Proposals for a discussion"), and California allows the cannabis
 * business's expenses (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04),
 * so the engine's Schedule C lines are the California amounts apart from the
 * differences Schedule CA line 3 and line 6 take.
 */

import {
  businessCreditAddBack,
  businessesOnReturn,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  farmsOnReturn,
  researchCreditDeductionReduction,
  type BusinessFactValue,
  type CaCannabisActivityFactValue,
  type FarmFactValue,
} from "../../../facts/index.js";
import { homeOfficeActualGap, sharedHomeGap } from "../../../federal/8829/lines.js";
import { line13Depreciation } from "../../../federal/schedule-c/attachments.js";
import {
  homeOfficeExpenses,
  homeOfficeGap,
  totalExpenses,
} from "../../../federal/schedule-c/lines.js";
import {
  conservationWaits,
  depreciationWaits,
  totalExpenses as farmExpenses,
} from "../../../federal/schedule-f/expenses.js";
import { grossIncomeWaits } from "../../../federal/schedule-f/income.js";
import { farmGap, interestLimitWaits } from "../../../federal/schedule-f/lines.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { californiaAdjustment, form3885AFigures } from "../3885a/lines.js";
import type { Figure4197 } from "./filingInfo.js";
import { californiaScheduleCDeductions, gapOf } from "./lines.js";

export const RETURN_WIDE_ADJUSTMENT_GAP =
  "Schedule CA (540) line 3 takes a federal credit's wage or research reduction, or a worker's California employee status, for all businesses at once, so one business's California deductions are not known.";
export const FARM_CALIFORNIA_GAP =
  "The cannabis farm states depreciation or a federal wage or health insurance credit, and the California amount of Schedule F line 33 can differ (ca-540-sched-ca-inst-2025::sec::line-6-farm-income-or-loss::b01); the farm fact holds only the federal amount.";
const OFFICE_GAPS = {
  partOfIncomeFromHome:
    "Not all of the business's gross income is from the home, so Schedule C line 30 is not known.",
  areaAllocation:
    "The owner's home offices total more than 300 square feet, and no fact gives the allocation, so Schedule C line 30 is not known.",
  daycarePartlyExclusive:
    "Part of the daycare area is used exclusively and part is not, so Schedule C line 30 is not known.",
  mixedMethods:
    "One of the owner's home offices uses the simplified method and another Form 8829, and no fact says whether they are in one home, so Schedule C line 30 is not known.",
  form4797Limit:
    "A Form 4797 sale of the business could change the home office's gross income limit, so Schedule C line 30 is not known.",
} as const;

/* The return-wide Schedule CA line 3 amounts that no one business carries. */
function returnWideGap(inputs: ResolverInputs, joint: boolean): string | undefined {
  const reclassified = inputs.factByKey.get(CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee);
  const differs =
    businessCreditAddBack(inputs.facts, joint) > 0 ||
    researchCreditDeductionReduction(inputs.facts, joint) > 0 ||
    reclassified === true;
  return differs ? RETURN_WIDE_ADJUSTMENT_GAP : undefined;
}

/*
 * A Schedule C or Form 8829 case the federal form does not handle; undefined
 * otherwise. A business that sells goods has line 28 too: "Total deductions do
 * not include cost of goods sold (COGS)" (ca-4197-inst-2025::sec::column-a::b02).
 */
function scheduleCGap(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]) {
  const line13 = line13Depreciation(business);
  if (line13.kind === "gap") return line13.reason;
  if (business.homeOfficeActual) {
    const gap = homeOfficeActualGap(business.homeOfficeActual) ?? sharedHomeGap(business, onReturn);
    if (gap) return gap;
  }
  const office = homeOfficeGap(business, onReturn);
  if (office) return OFFICE_GAPS[office];
  const figures = business.depreciation ? form3885AFigures(business.depreciation) : undefined;
  return figures?.gap;
}

/* Schedule C line 28 plus line 30, California amounts; undefined while a line waits. */
function businessDeductions(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): Figure4197 {
  const gap = scheduleCGap(business, onReturn);
  if (gap) return gapOf(gap);
  if (business.sellsGoods === undefined || line13Depreciation(business).kind !== "amount") {
    return undefined;
  }
  const line30 = homeOfficeExpenses(business, onReturn);
  const hasOffice = business.homeOffice !== undefined || business.homeOfficeActual !== undefined;
  if (hasOffice && line30 === undefined) return undefined;
  const depreciation = californiaAdjustment(business.depreciation);
  if (depreciation === undefined) return undefined;
  return californiaScheduleCDeductions(totalExpenses(business), line30, depreciation);
}

/*
 * Schedule F: "line 33 or line 49" (::column-a::b02).
 * DECISION (2026-11-28, by the author): column (b) takes Schedule F line 33
 * for a farm on either accounting method, never line 49.
 * - ca-4197-inst-2025::sec::column-a::b02: "Total deductions do not include
 *   cost of goods sold (COGS). The total amount of deductions claimed should
 *   come from ... Federal Schedule F (Form 1040), Profit or Loss From Farming,
 *   line 33 or line 49, using California amounts."
 * - Schedule F line 49 is "Cost of livestock, produce, grains, and other
 *   products sold" (the form's Part III), the farm's cost of goods sold.
 * The engine follows the first sentence: line 49 is the cost of goods sold
 * that the same block leaves out, and line 33 holds an accrual farm's expenses too.
 */
function farmDeductions(farm: FarmFactValue): Figure4197 {
  const gap = farmGap(farm);
  if (gap) return gapOf(gap);
  const credits = (farm.employmentCredits ?? 0) > 0 || (farm.smallEmployerHealthCredit ?? 0) > 0;
  if ((farm.expenses?.depreciation ?? 0) > 0 || credits) return gapOf(FARM_CALIFORNIA_GAP);
  if (
    depreciationWaits(farm) ||
    grossIncomeWaits(farm) ||
    conservationWaits(farm) ||
    interestLimitWaits(farm)
  ) {
    return undefined;
  }
  return farmExpenses(farm) ?? 0;
}

export interface CannabisActivityFigures {
  /* Column (b) for each activity whose schedule is on the return. */
  deductions: Figure4197[];
  /* The activity facts that name no business or farm on the return. */
  unlinkedKeys: string[];
}

/* Each cannabis activity's column (b) part. */
export function cannabisActivityDeductions(
  inputs: ResolverInputs,
  joint: boolean,
  activities: ReadonlyArray<{ key: string; value: CaCannabisActivityFactValue }>,
): CannabisActivityFigures {
  const businesses = businessesOnReturn(inputs.facts, joint).businesses;
  const farms = farmsOnReturn(inputs.facts, joint).farms;
  const onReturn = businesses.map((business) => business.value);
  const wide = returnWideGap(inputs, joint);
  const deductions: Figure4197[] = [];
  const unlinkedKeys: string[] = [];
  for (const activity of activities) {
    const business = businesses.find((each) => each.key === activity.value.businessKey);
    const farm = farms.find((each) => each.key === activity.value.farmKey);
    if (business && !farm) {
      deductions.push(wide ? gapOf(wide) : businessDeductions(business.value, onReturn));
    } else if (farm && !business) {
      deductions.push(farmDeductions(farm.value));
    } else {
      unlinkedKeys.push(activity.key);
    }
  }
  return { deductions, unlinkedKeys };
}
