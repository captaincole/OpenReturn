/*
 * Schedule CA (540) amounts from a business or rental: a contractor who is an
 * employee for California (facts/kinds/caEmployeeClassification.ts), and the
 * FTB 3885A depreciation and amortization differences (state/ca/3885a).
 */

import {
  businessCreditAddBack,
  businessesOnReturn,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  figuredLaborCreditReduction,
  researchCreditDeductionReduction,
} from "../../../facts/index.js";
import { buildingDeductionKinds } from "../../../federal/7205/figures.js";
import { spousePropertiesOnReturn } from "../../../federal/rentals/passive.js";
import { sum } from "../../../money.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { caResearchDeductionReduction } from "../3523/figures.js";
import { californiaDisabledAccessCredit } from "../3548/resolveInfo.js";
import { form3801Scope } from "../3801/formScope.js";
import { resolve3801Info } from "../3801/resolveInfo.js";
import type { Form3885AActivity } from "../3885a/filingInfo.js";
import { californiaAdjustment, form3885AFigures } from "../3885a/lines.js";
import { caDepreciationActivities } from "../3885a/resolveInfo.js";
import { californiaK1Amount } from "../k1California.js";
import { farmPlanCreditReduction } from "./farmPlanCredit.js";
import { section280EAddBack } from "./section280E.js";
import {
  statedDepreciationActivities,
  statedDifference,
  unstatedKeys,
  type StatedDepreciation,
} from "./statedDepreciation.js";

/*
 * ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01: a passive activity's
 * difference goes to FTB 3801. A business that is also reclassified for
 * California (worker status) leaves line 3 whole, depreciation included, so its
 * FTB 3885A difference is not added (employeeDepreciation). A passive business's difference is a gap: FTB 3801 does not model a passive
 * business. A rental's goes through FTB 3801 when the rental needs that form
 * (a passive loss or carryover, state/ca/3801/formScope.ts): line 5 then takes
 * FTB 3801's Schedule E adjustment. A passive rental with only gains uses FTB
 * 3885A alone (ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b02).
 */
export const PASSIVE_GAP =
  "A passive activity's California depreciation difference goes through form FTB 3801 (passive activity loss limitations), which is not modeled.";
export const RENTAL_WITHOUT_3801_GAP =
  "A passive rental with a loss or a prior year unallowed loss figures its Schedule CA line 5 amount on FTB 3801, and FTB 3801 is not filed (decisions.scope.must_file_3801 is false).";

/* The column B and C amounts for Schedule CA line 3 (businesses) or line 5 (rentals). */
export interface DepreciationAdjustment {
  subtraction: number;
  addition: number;
  /* Why the engine does not figure it; undefined when it does or while it waits. */
  gap?: string;
  /* An activity's figures wait for an answer. */
  waits?: boolean;
}

export interface CaEmployeeAmounts {
  grossIncome?: number;
  netProfit?: number;
  netLoss?: number;
  selfEmploymentTaxDeduction?: number;
  selfEmployedHealthInsurance?: number;
}

/* Whether a rental needs FTB 3801 for its line 5 amount; undefined while that is unknown. */
type Needs3801 = (factKey: string) => boolean | undefined;

/* FTB 3801's scope is figured only when a rental's difference asks for it. */
function rentalNeeds3801(inputs: ResolverInputs): Needs3801 {
  let found: ReturnType<typeof form3801Scope> | undefined;
  return (factKey) => {
    const scope = (found ??= form3801Scope(inputs));
    if (scope.triggeredBy.includes(factKey)) return true;
    return scope.undecidedPropertyKeys.includes(factKey) ? undefined : false;
  };
}

/* The activity's passive answer as line 3 or 5 reads it. */
function passiveForLine(
  activity: Pick<Form3885AActivity, "kind" | "factKey" | "passive">,
  needs3801: Needs3801,
) {
  return activity.kind === "rental" ? needs3801(activity.factKey) : activity.passive;
}

/* One activity's difference, as FTB 3885A or the stated California amount gives it. */
interface ActivityDifference {
  activity: Pick<Form3885AActivity, "kind" | "factKey" | "passive">;
  adjustment: { subtraction: number; addition: number } | undefined;
  gap?: string;
}

function form3885ADifferences(
  inputs: ResolverInputs,
  kind: "business" | "rental",
): ActivityDifference[] {
  return caDepreciationActivities(inputs)
    .filter((activity) => activity.kind === kind)
    .map((activity) => ({
      activity,
      gap: form3885AFigures(activity.depreciation).gap,
      adjustment: californiaAdjustment(activity.depreciation),
    }));
}

function statedDifferences(
  stated: StatedDepreciation[],
  kind: "business" | "rental",
): ActivityDifference[] {
  return stated
    .filter((activity) => activity.kind === kind)
    .map((activity) => ({
      activity: { kind, factKey: activity.factKey, passive: activity.passive },
      adjustment:
        activity.california === undefined
          ? undefined
          : statedDifference({ ...activity, california: activity.california }),
    }));
}

function adjustmentFor(
  inputs: ResolverInputs,
  kind: "business" | "rental",
  stated: StatedDepreciation[],
): DepreciationAdjustment {
  const differences = [...form3885ADifferences(inputs, kind), ...statedDifferences(stated, kind)];
  const needs3801 = kind === "rental" ? rentalNeeds3801(inputs) : () => undefined;
  const totals: DepreciationAdjustment = { subtraction: 0, addition: 0 };
  for (const { activity, adjustment, gap } of differences) {
    if (gap) return { ...totals, gap };
    if (adjustment === undefined) return { ...totals, waits: true };
    const differs = adjustment.subtraction > 0 || adjustment.addition > 0;
    const passive = differs ? passiveForLine(activity, needs3801) : undefined;
    if (differs && passive === undefined) return { ...totals, waits: true };
    if (differs && passive) {
      return { ...totals, gap: kind === "rental" ? RENTAL_WITHOUT_3801_GAP : PASSIVE_GAP };
    }
    totals.subtraction = sum(totals.subtraction, adjustment.subtraction);
    totals.addition = sum(totals.addition, adjustment.addition);
  }
  return totals;
}

/*
 * Line 6: the farms' stated depreciation against California's. A passive farm
 * is already a gap on federal Schedule F line 34, so no passive check here.
 */
function farmAdjustment(stated: StatedDepreciation[]): DepreciationAdjustment {
  const totals: DepreciationAdjustment = { subtraction: 0, addition: 0 };
  for (const farm of stated.filter((activity) => activity.kind === "farm")) {
    if (farm.california === undefined) return { ...totals, waits: true };
    const adjustment = statedDifference({ ...farm, california: farm.california });
    totals.subtraction = sum(totals.subtraction, adjustment.subtraction);
    totals.addition = sum(totals.addition, adjustment.addition);
  }
  return totals;
}

/*
 * A contractor who is an employee for California takes the whole Schedule C
 * profit or loss off line 3 ("enter the amount of federal business income from
 * line 3, column A, on line 3, column B",
 * ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04): its
 * depreciation leaves with it, so its FTB 3885A difference is not added again.
 * The stated totals cover "all such businesses" (caEmployeeClassification.ts)
 * and do not name them: with one business on the return it is that one
 * ("all"); with more, a business depreciation difference cannot be placed.
 */
const EMPLOYEE_DEPRECIATION_GAP =
  "The taxpayer is an employee for California for some Schedule C work, and the return has more than one business: the stated amounts do not say which business is reclassified, so its FTB 3885A depreciation difference cannot be left out of line 3.";

function reclassifiedBusiness(classified: boolean | undefined, businesses: number) {
  if (classified !== true || businesses === 0) return "none" as const;
  return businesses === 1 ? ("all" as const) : ("some" as const);
}

function employeeDepreciation(
  reclassified: "none" | "all" | "some",
  adjustment: DepreciationAdjustment,
): DepreciationAdjustment {
  if (reclassified === "all") return { subtraction: 0, addition: 0 };
  const differs = adjustment.subtraction > 0 || adjustment.addition > 0;
  return reclassified === "some" && differs
    ? { ...adjustment, gap: EMPLOYEE_DEPRECIATION_GAP }
    : adjustment;
}

/*
 * Line 5: the California adjustment of each K-1 whose federal items go on
 * Schedule E, column (c) of its California Schedule K-1 (k1California.ts).
 * With FTB 3801 filed, line 5 takes FTB 3801's worksheet instead, so the
 * answer is not asked and nothing waits on it: undefined, so Part I's totals
 * (partIWaits.ts) do not wait with nothing to ask. "waits" while a K-1 does
 * not state it and FTB 3801 does not file.
 */
function k1ScheduleEAdjustment(inputs: ResolverInputs) {
  const k1 = californiaK1Amount(
    inputs,
    ["schedule_e_part_ii", "schedule_e_part_iii"],
    "californiaScheduleEAdjustment",
  );
  if (k1.waitingKeys.length === 0) return { amount: k1.amount, waitingKeys: [] };
  const files3801 = resolve3801Info(inputs).mustFile?.["form-3801"]?.value === true;
  if (files3801) return { amount: undefined, waitingKeys: [] };
  return { amount: "waits" as const, waitingKeys: k1.waitingKeys };
}

/*
 * The worker-status answers are asked of a California filer with a business
 * (ca-540-sched-ca-inst-2025::sec::general-information::b19); the amounts once
 * the answer is yes.
 */
export function resolveActivityAdjustments(inputs: ResolverInputs) {
  const keys = CA_EMPLOYEE_CLASSIFICATION_KEYS;
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const hasBusiness = businessesOnReturn(inputs.facts, joint).businesses.length > 0;
  const classified = inputs.factByKey.get(keys.classifiedAsEmployee) as boolean | undefined;
  const amounts: CaEmployeeAmounts | undefined =
    classified === true
      ? {
          grossIncome: num(inputs, keys.grossIncome),
          netProfit: num(inputs, keys.netProfit),
          netLoss: num(inputs, keys.netLoss),
          selfEmploymentTaxDeduction: num(inputs, keys.selfEmploymentTaxDeduction),
          selfEmployedHealthInsurance: num(inputs, keys.selfEmployedHealthInsurance),
        }
      : undefined;
  const asked = files540 && hasBusiness;
  const addBack = businessCreditAddBack(inputs.facts, joint);
  const farmCredit = figuredLaborCreditReduction(inputs.facts, joint);
  const farmPlanCredit = farmPlanCreditReduction(inputs.facts, joint);
  const researchReduction = researchCreditDeductionReduction(inputs.facts, joint);
  const section179d = buildingDeductionKinds(inputs.facts);
  const businesses = businessesOnReturn(inputs.facts, joint).businesses;
  const employeeBusiness = reclassifiedBusiness(classified, businesses.length);
  const stated = statedDepreciationActivities(inputs.facts, joint).filter(
    (activity) => !(employeeBusiness === "all" && activity.kind === "business"),
  );
  const k1 = k1ScheduleEAdjustment(inputs);
  const research3523 = inputs.decisionByKey.get("decisions.scope.must_file_3523");
  // FTB 3523 files with Form 540 or Form 540NR (3523/resolveInfo.ts), and either return reduces the research expenses by it.
  const filesCalifornia =
    files540 || inputs.decisionByKey.get("decisions.scope.must_file_540nr") === true;
  return {
    caSection179d: section179d.business || section179d.rental ? section179d : undefined,
    caEmployeeAmounts: amounts,
    caBusinessCreditAddBack: addBack > 0 ? addBack : undefined,
    caSection280EAddBack: section280EAddBack(inputs),
    caFederalResearchReduction: researchReduction > 0 ? researchReduction : undefined,
    // FTB 3523 decided not to file: no California credit, so it reduces no research expense.
    caResearchCreditReduction: !filesCalifornia
      ? undefined
      : research3523 === false
        ? 0
        : caResearchDeductionReduction(inputs),
    caPassiveBusiness: businesses.some(
      (business) => business.value.materiallyParticipated === false,
    ),
    caDisabledAccessCredit: californiaDisabledAccessCredit(inputs),
    caFarmLaborCredits: farmCredit.credit > 0 ? farmCredit : undefined,
    caFarmPlanCredit: farmPlanCredit > 0 ? farmPlanCredit : undefined,
    businessDepreciationAdjustment: employeeDepreciation(
      employeeBusiness,
      adjustmentFor(inputs, "business", stated),
    ),
    rentalDepreciationAdjustment: adjustmentFor(inputs, "rental", stated),
    farmDepreciationAdjustment: farmAdjustment(stated),
    caK1ScheduleEAdjustment: k1.amount,
    activityMissingInputs: [
      // californiaScheduleEAdjustment on each K-1 holding with a Schedule E item (FTB 3801 not filed).
      ...(files540 ? k1.waitingKeys : []),
      // californiaDepreciation on each activity whose depreciation is stated as one amount (statedDepreciation.ts).
      ...(files540 ? unstatedKeys(stated) : []),
      ...workerStatusMissing(asked, classified, amounts),
    ],
  };
}

function workerStatusMissing(
  asked: boolean,
  classified: boolean | undefined,
  amounts: CaEmployeeAmounts | undefined,
): string[] {
  const keys = CA_EMPLOYEE_CLASSIFICATION_KEYS;
  return asked
    ? missingInputs({
        [keys.classifiedAsEmployee]: classified,
        ...(classified
          ? {
              [keys.grossIncome]: amounts?.grossIncome,
              [keys.netProfit]: amounts?.netProfit,
              [keys.netLoss]: amounts?.netLoss,
              [keys.selfEmploymentTaxDeduction]: amounts?.selfEmploymentTaxDeduction,
              [keys.selfEmployedHealthInsurance]: amounts?.selfEmployedHealthInsurance,
            }
          : {}),
      })
    : [];
}
