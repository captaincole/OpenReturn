import { getQbiAggregationFacts } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { qbiBusinesses } from "../qbi/resolveInfo.js";
import { qbiMustFile } from "../qbi/whichForm.js";
import type { Form8995AScheduleBFilingInfo } from "./filingInfo.js";
import { aggregationMembers } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8995_a_schedule_b";

/*
 * Who files: "If you qualify and choose to aggregate multiple trades or businesses
 * into a single trade or business, you must complete Schedule B before starting
 * Part I" (irs-8995a-inst-2025::sec::schedule-b-form-8995-a-aggregation-of::b01),
 * every year (::determining-your-qbi-deduction::b14; irs-8995-inst-2025::sec::specific-instructions::b01;
 * 26 CFR 1.199A-4(c)(2)), whether Form 8995 or Form 8995-A figures the deduction.
 * Line 2's explanation is asked when the aggregation changed; aggregated members'
 * specifiedService, W-2 wages, and UBIA are asked here too (Form 8995 does not ask them).
 */
export function resolve8995AScheduleBInfo(inputs: ResolverInputs): Form8995AScheduleBFilingInfo {
  const form8995A = qbiMustFile(inputs, "form-8995-a").value;
  const form8995 = qbiMustFile(inputs, "form-8995").value;
  const qbiFiles = form8995A === true || form8995 === true;
  const qbiUndecided = !qbiFiles && (form8995A === undefined || form8995 === undefined);
  const aggregations = getQbiAggregationFacts(inputs.facts);
  const keys = aggregations.map((aggregation) => aggregation.key);
  const businesses = aggregations.length > 0 ? qbiBusinesses(inputs).businesses : [];
  const missingMembers = [
    ...new Set(
      aggregations.flatMap((aggregation) =>
        aggregationMembers(aggregation.value, businesses)
          .filter(
            (member) =>
              member.specifiedService === undefined ||
              member.w2WagesPaid === undefined ||
              member.qualifiedPropertyUbia === undefined,
          )
          .map((member) => member.factKey),
      ),
    ),
  ];
  return {
    mustFile: {
      "form-8995-a-schedule-b": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks:
          keys.length > 0 && qbiUndecided
            ? []
            : [
                {
                  rule: "fallback: Form 8995 or Form 8995-A files and the taxpayer aggregates trades or businesses",
                  value: keys.length > 0 && qbiFiles,
                  triggeredByFactKeys: keys,
                },
              ],
      }),
    },
    missingInputs: {
      "form-8995-a-schedule-b": [
        ...aggregations
          .filter(({ value }) => value.changedFromPriorYear && !value.changeExplanation)
          .map((aggregation) => aggregation.key),
        ...missingMembers,
      ],
    },
    qbiAggregations: aggregations.length > 0 ? aggregations : undefined,
  };
}
