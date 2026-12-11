import {
  BUSINESS_INTEREST_LIMIT_KEY,
  farmsOnReturn,
  governmentFarmPaymentsByFarm,
  miscCropInsuranceByFarm,
  unsettledGovernmentFarmPaymentKeys,
  unsettledMiscCropInsuranceKeys,
  type FarmFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { withDeclinedFarms } from "../3115/declined.js";
import { withDeclinedWorkOpportunityFarms } from "../5884/declined.js";
import { depreciationWaits } from "./expenses.js";
import type { ScheduleFFilingInfo } from "./filingInfo.js";
import { incomeWaits, inventoryMethodWaits } from "./income.js";
import { farmAtRiskWaits, isLoss, profitBeforeLossRules } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_schedule_f";

/*
 * A spouse's farm is on this return only when filing jointly; an unknown
 * status counts it until the status is known, as for Schedule C.
 */
export function farmsForReturn(inputs: ResolverInputs) {
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const onReturn = farmsOnReturn(inputs.facts, joint);
  // MANUAL EDIT: a Form 3115 adjustment or Form 5884 credit the decision keeps off the return is a gap (3115/declined.ts, 5884/declined.ts).
  return {
    ...onReturn,
    farms: withDeclinedWorkOpportunityFarms(
      withDeclinedFarms(onReturn.farms, inputs),
      inputs,
      joint,
    ),
  };
}

/*
 * An answer the farm's lines need is missing: line C, line E, line F (and G
 * after a Yes), the CCC loan election, the inventory valuation method for the
 * line 49 footnote, whether line 14 needs Form 4562, box 36 for a loss, or
 * Form 6198's amounts at risk with box 36b.
 */
export function farmAnswersMissing(farm: FarmFactValue): boolean {
  const before = profitBeforeLossRules(farm);
  return (
    farm.accountingMethod === undefined ||
    farm.materiallyParticipated === undefined ||
    farm.paymentsRequire1099 === undefined ||
    (farm.paymentsRequire1099 === true && farm.filedRequired1099 === undefined) ||
    incomeWaits(farm) ||
    inventoryMethodWaits(farm) ||
    depreciationWaits(farm) ||
    (farm.materiallyParticipated === true &&
      isLoss(before) &&
      farm.allInvestmentAtRisk === undefined) ||
    farmAtRiskWaits(farm)
  );
}

/*
 * A farm that a Form 1099-G (boxes 7/9) or Form 1099-MISC (box 9) names must
 * include those amounts in its stated lines: 1099-G box 7 on line 4a or 6a,
 * box 9 in line 4a and marketGain, and 1099-MISC box 9 on line 6a
 * (irs-1040sf-inst-2025::sec::part-i::b02, ::lines-4a-and-4b::b01, ::b03).
 */
function missingLinked1099Amount(
  farm: FarmFactValue,
  gov: { box7: number; box9: number } | undefined,
  miscCropInsurance: number | undefined,
): boolean {
  if (gov !== undefined) {
    if (
      gov.box9 > 0 &&
      ((farm.marketGain ?? 0) < gov.box9 || (farm.agriculturalProgramPayments ?? 0) < gov.box9)
    ) {
      return true;
    }
    if (sum(farm.agriculturalProgramPayments, farm.cropInsurance) < sum(gov.box7, gov.box9)) {
      return true;
    }
  }
  if (miscCropInsurance !== undefined && miscCropInsurance > 0) {
    if ((farm.cropInsurance ?? 0) < miscCropInsurance) return true;
  }
  if (
    sum(farm.agriculturalProgramPayments, farm.cropInsurance) <
    sum(gov?.box7, gov?.box9, miscCropInsurance)
  ) {
    return true;
  }
  return false;
}

/*
 * irs-1040sf-inst-2025::sec::general-instructions::b01: "Use Schedule F (Form
 * 1040) to report farm income and expenses", one for each farm (a qualified
 * joint venture files one for each spouse, ::qualified-joint-venture-qjv::b01).
 * A farm fact on the return files it; a fact that cannot be read or an
 * unsettled 1099-G (boxes 7/9) or 1099-MISC (box 9) leaves the question open,
 * so Cade asks again. The explicit decision still wins.
 */
export function resolveScheduleFInfo(inputs: ResolverInputs): ScheduleFFilingInfo {
  const { farms, malformedKeys } = farmsForReturn(inputs);
  const govOpen = unsettledGovernmentFarmPaymentKeys(inputs.facts);
  const miscOpen = unsettledMiscCropInsuranceKeys(inputs.facts);
  const govByFarm = governmentFarmPaymentsByFarm(inputs.facts);
  const miscByFarm = miscCropInsuranceByFarm(inputs.facts);
  const files = farms.length > 0;
  const open = malformedKeys.length > 0 || ((govOpen.length > 0 || miscOpen.length > 0) && !files);
  const fallback = {
    rule: "fallback: a farm fact (Schedule F)",
    value: files,
    triggeredByFactKeys: farms.map((farm) => farm.key),
  };
  return {
    mustFile: {
      "schedule-f": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks: open ? [] : [fallback],
      }),
    },
    missingInputs: {
      "schedule-f": missingInputs(
        Object.fromEntries([
          ...malformedKeys.map((key) => [key, undefined]),
          ...govOpen.map((key) => [key, undefined]),
          ...miscOpen.map((key) => [key, undefined]),
          ...farms
            .filter(
              (farm) =>
                farmAnswersMissing(farm.value) ||
                missingLinked1099Amount(
                  farm.value,
                  govByFarm.get(farm.key),
                  miscByFarm.get(farm.key),
                ),
            )
            .map((farm) => [farm.key, undefined]),
          ...(farms.some(
            ({ value }) =>
              value.interestLimitHold?.kind === "waits" && value.interestLimitHold.answer,
          )
            ? [[BUSINESS_INTEREST_LIMIT_KEY, undefined]]
            : []),
        ]),
      ),
    },
    farms,
  };
}

/* Schedule SE and the forms that add farm income wait while Schedule F's must-file answer is open. */
export function scheduleFOpen(inputs: ResolverInputs): boolean {
  return resolveScheduleFInfo(inputs).mustFile?.["schedule-f"]?.value === undefined;
}
