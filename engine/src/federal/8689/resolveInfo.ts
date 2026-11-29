import { readUsviIncomeAllocationFact, USVI_INCOME_ALLOCATION_KEY } from "../../facts/index.js";
import { sum } from "../../money.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8689FilingInfo } from "./filingInfo.js";
import { hasUsviIncome, partILines } from "./lines.js";

/*
 * Who files: "If you were a U.S. citizen or resident alien (other than a bona
 * fide resident of the USVI) and had income from sources in the USVI or income
 * effectively connected with the conduct of a trade or business in the USVI"
 * (irs-8689-form-2025::sec::future-developments::b01). On a joint return the
 * spouse with the higher AGI decides (::b02), and the fact states that
 * person's answer. A fact that lacks a required answer files the form and is
 * listed again; with the decision and no fact, the fact is listed. The
 * decision still wins.
 */
export function resolve8689Info(inputs: ResolverInputs): Form8689FilingInfo {
  const read = readUsviIncomeAllocationFact(inputs.facts);
  const answers = typeof read === "object" ? read : undefined;
  const partI = answers === undefined ? undefined : partILines(answers);
  const files =
    answers !== undefined &&
    !answers.bonaFideResidentAllYear &&
    partI !== undefined &&
    hasUsviIncome(partI);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8689",
    fallbacks: [
      {
        rule: "fallback: income from the USVI, and not a bona fide resident of the USVI all year",
        value: files || read === "incomplete",
        triggeredByFactKeys: read === "absent" ? [] : [USVI_INCOME_ALLOCATION_KEY],
      },
    ],
  });
  const filed = mustFile.value === true;
  const waits = filed && answers === undefined;
  return {
    mustFile: { "form-8689": mustFile },
    missingInputs: {
      "form-8689": missingInputs(waits ? { [USVI_INCOME_ALLOCATION_KEY]: undefined } : {}),
    },
    form8689Answers: filed ? answers : undefined,
    form8689PartI: filed ? partI : undefined,
  };
}

/*
 * Schedule 3's must-file: Form 8689 files with a payment to the USVI (lines
 * 37 to 39) or with the person paying line 45 when filing, so line 13z can
 * hold lines 41 and 46. While the form waits for its answers, true too, so
 * line 15 waits with it.
 */
export function usviPaymentsReachSchedule3(inputs: ResolverInputs): boolean {
  const info = resolve8689Info(inputs);
  if (info.mustFile?.["form-8689"]?.value !== true) return false;
  const answers = info.form8689Answers;
  if (answers === undefined) return true;
  const paid = sum(
    answers.incomeTaxWithheld,
    answers.estimatedTaxPayments,
    answers.extensionPayment,
  );
  return paid > 0 || answers.paysBalanceWithReturn;
}
