import { getQbiAggregationFacts } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { qbiMustFile } from "../qbi/whichForm.js";
import type { Form8995AScheduleBFilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8995_a_schedule_b";

/*
 * Who files: "If you qualify and choose to aggregate multiple trades or businesses
 * into a single trade or business, you must complete Schedule B before starting
 * Part I" (irs-8995a-inst-2025::sec::schedule-b-form-8995-a-aggregation-of::b01),
 * every year (::determining-your-qbi-deduction::b14). A stated aggregation files
 * it, with Form 8995-A. Line 2's explanation is asked when the aggregation changed.
 */
export function resolve8995AScheduleBInfo(inputs: ResolverInputs): Form8995AScheduleBFilingInfo {
  const form8995A = qbiMustFile(inputs, "form-8995-a").value;
  const aggregations = getQbiAggregationFacts(inputs.facts);
  const keys = aggregations.map((aggregation) => aggregation.key);
  return {
    mustFile: {
      "form-8995-a-schedule-b": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks:
          keys.length > 0 && form8995A === undefined
            ? []
            : [
                {
                  rule: "fallback: Form 8995-A files and the taxpayer aggregates trades or businesses",
                  value: keys.length > 0 && form8995A === true,
                  triggeredByFactKeys: keys,
                },
              ],
      }),
    },
    missingInputs: {
      "form-8995-a-schedule-b": aggregations
        .filter(({ value }) => value.changedFromPriorYear && !value.changeExplanation)
        .map((aggregation) => aggregation.key),
    },
    qbiAggregations: aggregations.length > 0 ? aggregations : undefined,
  };
}
