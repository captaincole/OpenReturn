/*
 * Column (b) of the Part I CBIS row: each cannabis business's deductions, from
 * the same Schedule C and Schedule F arithmetic the federal forms use, in
 * California amounts (ca-4197-inst-2025::sec::column-a::b02).
 *
 * California allows a licensed cannabis business's expenses
 * (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04), so a
 * business subject to IRC 280E is read as its Schedule C lines are figured
 * without the rule (decision 4197-1); the engine's Schedule C lines are then
 * the California amounts apart from the differences Schedule CA line 3 and
 * line 6 take.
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
import {
  withDeclinedWorkOpportunityBusinesses,
  withDeclinedWorkOpportunityFarms,
} from "../../../federal/5884/declined.js";
import { buildingDeductionKinds } from "../../../federal/7205/figures.js";
import { homeOfficeActualGap, sharedHomeGap } from "../../../federal/8829/lines.js";
import { businessInterestGap } from "../../../federal/8990/receivers.js";
import { line13Depreciation } from "../../../federal/schedule-c/attachments.js";
import {
  homeOfficeExpenses,
  homeOfficeGap,
  totalExpenses,
} from "../../../federal/schedule-c/lines.js";
import { withoutSection280E } from "../../../federal/schedule-c/subjectTo280E.js";
import { carAndTruckGap, fleetRateNotAllowed } from "../../../federal/schedule-c/vehicles.js";
import {
  conservationWaits,
  depreciationWaits,
  totalExpenses as farmExpenses,
} from "../../../federal/schedule-f/expenses.js";
import { grossIncomeWaits } from "../../../federal/schedule-f/income.js";
import { farmGap, interestLimitWaits } from "../../../federal/schedule-f/lines.js";
import { roundDollars } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { caResearchDeductionReduction } from "../3523/figures.js";
import { agTransportDeductionReduction } from "../3547/deductionReduction.js";
import { resolve3547Info } from "../3547/resolveInfo.js";
import { californiaDisabledAccessCredit } from "../3548/resolveInfo.js";
import { freshFruitDeductionReduction } from "../3814/deductionReduction.js";
import { resolve3814Info } from "../3814/resolveInfo.js";
import { homelessHiringDeductionReduction } from "../3831/deductionReduction.js";
import { resolve3831Info } from "../3831/resolveInfo.js";
import { californiaAdjustment, form3885AFigures } from "../3885a/lines.js";
import { farmPlanCreditReduction } from "../schedule-ca/farmPlanCredit.js";
import { statedDifference } from "../schedule-ca/statedDepreciation.js";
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

type WideStatus = { kind: "ok" } | { kind: "waits" } | { kind: "gap"; reason: string };

/*
 * California credit deduction reductions that Schedule CA (540) applies at the
 * schedule level (line 3 or line 6) without naming one business or farm:
 * FTB 3831, FTB 3547, and FTB 3814.
 */
function sameCostCreditStatus(
  inputs: ResolverInputs,
  line: "line3" | "line6",
  gapReason: string,
): WideStatus {
  let waits = false;

  const homeless = homelessHiringDeductionReduction(resolve3831Info(inputs), line);
  if (homeless === undefined) {
    waits = true;
  } else if (typeof homeless !== "number") {
    return { kind: "gap", reason: homeless.reason };
  } else if (homeless > 0) {
    return { kind: "gap", reason: gapReason };
  }

  const agTransport = agTransportDeductionReduction(resolve3547Info(inputs), line);
  if (agTransport === undefined) {
    waits = true;
  } else if (agTransport > 0) {
    return { kind: "gap", reason: gapReason };
  }

  const freshFruit = freshFruitDeductionReduction(resolve3814Info(inputs), line);
  if (freshFruit === undefined) {
    waits = true;
  } else if (freshFruit > 0) {
    return { kind: "gap", reason: gapReason };
  }

  return waits ? { kind: "waits" } : { kind: "ok" };
}

/* The return-wide Schedule CA line 3 amounts that no one business carries. */
function returnWideBusinessStatus(inputs: ResolverInputs, joint: boolean): WideStatus {
  const reclassified = inputs.factByKey.get(CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee);
  if (
    businessCreditAddBack(inputs.facts, joint) > 0 ||
    researchCreditDeductionReduction(inputs.facts, joint) > 0 ||
    reclassified === true ||
    buildingDeductionKinds(inputs.facts).business
  ) {
    return { kind: "gap", reason: RETURN_WIDE_ADJUSTMENT_GAP };
  }

  let waits = false;

  const caResearch = caResearchDeductionReduction(inputs);
  if (caResearch !== undefined) {
    if (typeof caResearch === "number") {
      if (caResearch > 0) return { kind: "gap", reason: RETURN_WIDE_ADJUSTMENT_GAP };
    } else if ("gap" in caResearch) {
      return { kind: "gap", reason: caResearch.gap };
    } else {
      waits = true;
    }
  }

  const caDisabled = californiaDisabledAccessCredit(inputs);
  if (caDisabled !== undefined) {
    if (typeof caDisabled === "number") {
      if (caDisabled > 0) return { kind: "gap", reason: RETURN_WIDE_ADJUSTMENT_GAP };
    } else if ("gap" in caDisabled) {
      return { kind: "gap", reason: caDisabled.gap };
    } else {
      waits = true;
    }
  }

  const sameCost = sameCostCreditStatus(inputs, "line3", RETURN_WIDE_ADJUSTMENT_GAP);
  if (sameCost.kind === "gap") return sameCost;
  if (sameCost.kind === "waits") waits = true;

  return waits ? { kind: "waits" } : { kind: "ok" };
}

/* The return-wide Schedule CA line 6 amounts that no one farm carries. */
function returnWideFarmStatus(inputs: ResolverInputs, joint: boolean): WideStatus {
  if (farmPlanCreditReduction(inputs.facts, joint) > 0) {
    return { kind: "gap", reason: FARM_CALIFORNIA_GAP };
  }
  return sameCostCreditStatus(inputs, "line6", FARM_CALIFORNIA_GAP);
}

/*
 * A Schedule C or Form 8829 case the federal form does not handle; undefined
 * otherwise. A business that sells goods has line 28 too: "Total deductions do
 * not include cost of goods sold (COGS)" (ca-4197-inst-2025::sec::column-a::b02).
 */
function scheduleCGap(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]) {
  const line13 = line13Depreciation(business);
  if (line13.kind === "gap") return line13.reason;
  const interest = businessInterestGap(business);
  if (interest !== undefined && interest !== "waits") return interest.reason;
  const vehicle = carAndTruckGap(business);
  if (vehicle) return vehicle;
  if (business.wageCreditGap) return business.wageCreditGap;
  if (business.homeOfficeActual) {
    const gap = homeOfficeActualGap(business.homeOfficeActual) ?? sharedHomeGap(business, onReturn);
    if (gap) return gap;
  }
  const office = homeOfficeGap(business, onReturn);
  if (office) return OFFICE_GAPS[office];
  const figures = business.depreciation ? form3885AFigures(business.depreciation) : undefined;
  return figures?.gap;
}

/*
 * California depreciation adjustment for a Schedule C business: FTB 3885A when
 * Form 4562 asset rows are present, or the stated californiaDepreciation
 * difference (schedule-ca/statedDepreciation.ts) when expenses.depreciation > 0.
 * Undefined while a required California amount waits.
 */
function businessDepreciationAdjustment(
  business: BusinessFactValue,
): { subtraction: number; addition: number } | undefined {
  if (business.depreciation !== undefined) return californiaAdjustment(business.depreciation);
  const federal = business.expenses?.depreciation;
  if (federal === undefined || federal <= 0) return { subtraction: 0, addition: 0 };
  if (business.californiaDepreciation === undefined) return undefined;
  const difference = statedDifference({
    kind: "business",
    factKey: "",
    federal,
    california: business.californiaDepreciation,
  });
  return {
    subtraction: roundDollars(difference.subtraction),
    addition: roundDollars(difference.addition),
  };
}

/* Schedule C line 28 plus line 30, California amounts; undefined while a line waits. */
function businessDeductions(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): Figure4197 {
  const gap = scheduleCGap(business, onReturn);
  if (gap) return gapOf(gap);
  if (
    business.sellsGoods === undefined ||
    line13Depreciation(business).kind !== "amount" ||
    businessInterestGap(business) === "waits" ||
    fleetRateNotAllowed(business)
  ) {
    return undefined;
  }
  const line30 = homeOfficeExpenses(business, onReturn);
  const hasOffice = business.homeOffice !== undefined || business.homeOfficeActual !== undefined;
  if (hasOffice && line30 === undefined) return undefined;
  const depreciation = businessDepreciationAdjustment(business);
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
  const businesses = withDeclinedWorkOpportunityBusinesses(
    businessesOnReturn(inputs.facts, joint).businesses,
    inputs,
    joint,
  );
  const farms = withDeclinedWorkOpportunityFarms(
    farmsOnReturn(inputs.facts, joint).farms,
    inputs,
    joint,
  );
  /*
   * DECISION (2026-12-10, by the author, 4197-1): column (b) takes a business
   * subject to IRC 280E at its deductions before the disallowance.
   * - Column (b): "Enter in column (b) the total deductions claimed this year
   *   ... using California amounts" (ca-4197-inst-2025::sec::column-a::b02).
   * - Federal Schedule C claims none of them (IRC 280E,
   *   usc-26-2025::sec::s280e::text; schedule-c decision schedule-c-2).
   * California claims them (R&TC 17209, ca-rtc-2025::sec::s17209::a), and an
   * FTB 4197 activity is a licensed one, so column (b) reads the Schedule C
   * lines figured without the rule: $310,000 of expenses print $310,000, not 0.
   */
  const onReturn = withoutSection280E(businesses.map((business) => business.value));
  const wideBusiness = returnWideBusinessStatus(inputs, joint);
  const wideFarm = returnWideFarmStatus(inputs, joint);
  const deductions: Figure4197[] = [];
  const unlinkedKeys: string[] = [];
  for (const activity of activities) {
    const index = businesses.findIndex((each) => each.key === activity.value.businessKey);
    const business = index < 0 ? undefined : { value: onReturn[index]! };
    const farm = farms.find((each) => each.key === activity.value.farmKey);
    if (business && !farm) {
      if (wideBusiness.kind === "gap") {
        deductions.push(gapOf(wideBusiness.reason));
      } else if (wideBusiness.kind === "waits") {
        deductions.push(undefined);
      } else {
        deductions.push(businessDeductions(business.value, onReturn));
      }
    } else if (farm && !business) {
      if (wideFarm.kind === "gap") {
        deductions.push(gapOf(wideFarm.reason));
      } else if (wideFarm.kind === "waits") {
        deductions.push(undefined);
      } else {
        deductions.push(farmDeductions(farm.value));
      }
    } else {
      unlinkedKeys.push(activity.key);
    }
  }
  return { deductions, unlinkedKeys };
}
