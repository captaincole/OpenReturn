import { isK1FactKey, type K1FactValue } from "../../facts/index.js";
import { factsInCategory, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { qbiIncomeMayExceedThreshold } from "../qbi/incomeBound.js";
import { qbiBusinesses } from "../qbi/resolveInfo.js";
import { qbiMustFile } from "../qbi/whichForm.js";
import type { Form8995AScheduleAFilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8995_a_schedule_a";

/*
 * Part II is for an SSTB that is a publicly traded partnership
 * (irs-8995a-inst-2025::sec::schedule-a-form-8995-a-specified-service::b01). A
 * K-1's qualified PTP income is not modeled (federal/passThrough/routing.ts
 * makes the K-1 a gap), so neither is Part II.
 */
export const QUALIFIED_PTP_INCOME_GAP =
  "A K-1 reports qualified PTP income on its section 199A statement, which the engine does not model; Schedule A (Form 8995-A) Part II holds an SSTB that is a publicly traded partnership.";

function k1sWithPtpIncome(inputs: ResolverInputs): string[] {
  return factsInCategory(inputs, "k1")
    .filter((row) => isK1FactKey(row.key))
    .filter((row) => ((row.value as K1FactValue).section199A?.qualifiedPtpIncome ?? 0) !== 0)
    .map((row) => row.key);
}

/*
 * Who files: a Form 8995-A filer with an SSTB whose taxable income is in the
 * phase-in range (::specified-service::b01). The resolver cannot read taxable
 * income, so it tests the upper bound Form 8995-A uses (qbiIncomeMayExceedThreshold):
 * an SSTB and a bound above the threshold file it. When the income ends up outside
 * the range, line 5 is 0 and the schedule leaves the return (filesOnlyWithAmountOn
 * in bindings.ts). An unanswered specified-service question does not file it; the
 * answer does. While Form 8995-A's own answer waits, so does this one.
 */
export function resolve8995AScheduleAInfo(inputs: ResolverInputs): Form8995AScheduleAFilingInfo {
  const form8995A = qbiMustFile(inputs, "form-8995-a").value;
  const sstbs = qbiBusinesses(inputs).businesses.filter(
    (business) => business.specifiedService === true,
  );
  const candidate = sstbs.length > 0 && qbiIncomeMayExceedThreshold(inputs);
  const ptp = k1sWithPtpIncome(inputs);
  return {
    mustFile: {
      "form-8995-a-schedule-a": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks:
          candidate && form8995A === undefined
            ? []
            : [
                {
                  rule: "fallback: Form 8995-A files, an SSTB, and taxable income that may exceed the threshold",
                  value: candidate && form8995A === true,
                  triggeredByFactKeys: sstbs.map((business) => business.factKey),
                },
              ],
      }),
    },
    qualifiedPtpIncomeGap: ptp.length > 0 ? QUALIFIED_PTP_INCOME_GAP : undefined,
  };
}
