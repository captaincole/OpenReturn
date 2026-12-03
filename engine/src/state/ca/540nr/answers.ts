/*
 * The stated answers Form 540NR reads, the same ones Form 540 reads
 * (540/answers.ts), and the ones each line asks for once the return reaches
 * it: the amount for line 102 when the refund is not all refunded (and that
 * decision once an amount is stated), a renter's
 * credit record that stops short (with the Form 540NR record's months), and
 * the name of a qualifying surviving spouse's child who is not a dependent.
 * Form 540NR has no principal residence block, so the residence is not asked.
 * A separate return with a blind spouse asks Form 540's line 8 answer too.
 */

import {
  BLINDNESS_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_RETURN_AMOUNT_KEYS,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  RETURN_HEADER_KEYS,
  getDependentFacts,
  isClaimedDependent,
  type CaRentersCreditFactValue,
} from "../../../facts/index.js";
import { californiaFilingStatusOf, type ResolverInputs } from "../../../resolverInputs.js";
import type { FilingStatus } from "../../../values.js";
import type { Form540Answers } from "../540/filingInfo.js";
import { claimableOnReturn, rentersRecordComplete } from "../540/lines.js";
import { RENTERS_CHART_FIRST_MONTH } from "./lines.js";

/*
 * The Form 540NR record holds every answer its questions reach: the months
 * first (question 1), then, at 6 months or more, Form 540's questions.
 */
export function nonresidentRentersRecordComplete(
  record: CaRentersCreditFactValue,
  status: FilingStatus | undefined,
  claimable: boolean,
): boolean {
  const months = record.californiaResidentRentalMonths;
  if (months === undefined) return false;
  return months < RENTERS_CHART_FIRST_MONTH || rentersRecordComplete(record, status, claimable);
}

const REFUND_ALL_KEY = "decisions.refund.refund_full_overpayment_ca";

export function askedAnswers(
  inputs: ResolverInputs,
  found: Form540Answers,
): Record<string, unknown> {
  const status = californiaFilingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const renters = found.rentersRecord;
  const noDependent =
    getDependentFacts(inputs.facts).filter((fact) => isClaimedDependent(fact.dependent)).length ===
    0;
  const refundAll = inputs.decisionByKey.get(REFUND_ALL_KEY);
  return {
    ...(refundAll === false
      ? { [CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax]: found.appliedTo2026EstimatedTax }
      : {}),
    // A stated amount to apply is used only with the decision not to refund it all: ask it.
    ...(found.appliedTo2026EstimatedTax !== undefined ? { [REFUND_ALL_KEY]: refundAll } : {}),
    ...(renters !== undefined &&
    !nonresidentRentersRecordComplete(renters, status, claimableOnReturn(found, joint))
      ? { [CA_RENTERS_CREDIT_KEY]: undefined }
      : {}),
    ...(status === "qualifying_surviving_spouse" && noDependent
      ? {
          [RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName]:
            found.header.qualifyingSurvivingSpouseChildName,
        }
      : {}),
  };
}

/*
 * A separate return with a blind spouse asks whether the spouse had no gross
 * income: line 8 is Form 540's rule (540/exemptions.ts), which counts that
 * spouse (ca-rtc-2025::sec::s17054::f). Whether the spouse itemizes is not
 * asked: line 18 takes Schedule CA (540NR) Part III line 30, which does not
 * read it.
 */
export function separateReturnAnswers(
  inputs: ResolverInputs,
  found: Form540Answers | undefined,
): Record<string, unknown> {
  if (found === undefined) return {};
  if (californiaFilingStatusOf(inputs) !== "married_filing_separately") return {};
  if (inputs.factByKey.get(BLINDNESS_KEYS.spouse) !== true) return {};
  return { [CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseNoGrossIncome]: found.spouseNoGrossIncome };
}
