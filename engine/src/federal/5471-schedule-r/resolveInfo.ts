import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form5471ScheduleRTotals } from "./distributions.js";
import type { Form5471ScheduleRFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Category 4 or 5a filer of Form 5471 completes separate
 * Schedule R for the corporation (the chart on page 8 of the instructions,
 * irs-5471-inst-2025::sec::schedule-a::b01), "Schedule R is used to report
 * basic information pertaining to distributions from foreign corporations"
 * (::schedule-r::b01). It files with no distribution too: "When a schedule is
 * required but all amounts are zero, the schedule should still be filed"
 * (::who-must-file::b01). The explicit decision still wins. The form lists
 * the Schedule R fact of each such corporation that has none.
 */
export function resolve5471ScheduleRInfo(inputs: ResolverInputs): Form5471ScheduleRFilingInfo {
  const totals = form5471ScheduleRTotals(inputs);
  const corporations = totals?.corporations ?? [];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_r",
    fallbacks: [
      {
        rule: `fallback: ${corporations.length} Form 5471 copy(ies) of a Category 4 or 5a filer`,
        value: corporations.length > 0,
        triggeredByFactKeys: corporations.map((entry) => entry.corporation.key),
      },
    ],
  });
  const waiting = corporations
    .filter((entry) => entry.rows === undefined)
    .map((entry) => entry.factKey);
  return {
    mustFile: { "form-5471-schedule-r": resolution },
    missingInputs: { "form-5471-schedule-r": resolution.value === true ? waiting : [] },
    form5471ScheduleR: totals,
  };
}
