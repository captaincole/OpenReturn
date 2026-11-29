import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { scheduleJTotals } from "./copies.js";
import type { Form5471ScheduleJFilingInfo } from "./filingInfo.js";

/* Schedule J attaches to Form 5471 ("Attach to Form 5471", irs-5471-schj-face-2025::sec::face-header::b01): no Form 5471, no Schedule J. */
const FORM_5471_DECISION = "decisions.scope.must_file_5471";

/*
 * Who files: a Form 5471 filer in Category 1a, 4 or 5a completes separate
 * Schedule J (the chart, irs-5471-inst-2025::sec::schedule-a::b01) "to report
 * a CFC's accumulated E&P" (::schedule-j::b01), one for each separate category
 * of income (copies.ts). The explicit decision still wins. The form lists the
 * Schedule J fact of each corporation whose answers are still missing.
 */
export function resolve5471ScheduleJInfo(inputs: ResolverInputs): Form5471ScheduleJFilingInfo {
  const noForm5471 = inputs.decisionByKey.get(FORM_5471_DECISION) === false;
  const totals = noForm5471 ? { copies: [], waiting: [] } : scheduleJTotals(inputs);
  const corporationKeys = [...new Set(totals.copies.map((copy) => copy.form5471.key))];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_j",
    fallbacks: [
      {
        rule: `fallback: ${corporationKeys.length} Form 5471 filing(s) in Category 1a, 4 or 5a`,
        value: totals.copies.length > 0,
        triggeredByFactKeys: corporationKeys,
      },
    ],
  });
  return {
    mustFile: { "form-5471-schedule-j": resolution },
    missingInputs: { "form-5471-schedule-j": resolution.value === true ? totals.waiting : [] },
    form5471ScheduleJ: totals,
  };
}
