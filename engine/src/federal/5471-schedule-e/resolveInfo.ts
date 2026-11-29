import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { scheduleETotals } from "./copies.js";
import type { Form5471ScheduleEFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5471 filer whose category completes separate Schedule E,
 * "to report taxes paid, accrued, or deemed paid" by the foreign corporation
 * (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b01), even a
 * noncorporate U.S. shareholder ("Schedule E must be completed even for
 * noncorporate U.S. shareholders", the same block). The categories are the
 * chart's (copies.ts). The explicit decision still wins. The form lists the
 * Schedule E fact of each corporation whose answers are still missing.
 */
export function resolve5471ScheduleEInfo(inputs: ResolverInputs): Form5471ScheduleEFilingInfo {
  const totals = scheduleETotals(inputs);
  const copies = totals?.copies ?? [];
  const corporationKeys = [...new Set(copies.map((copy) => copy.corporation.key))];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_e",
    fallbacks: [
      {
        rule: `fallback: ${corporationKeys.length} foreign corporation(s) whose Form 5471 completes separate Schedule E`,
        value: copies.length > 0,
        triggeredByFactKeys: corporationKeys,
      },
    ],
  });
  return {
    mustFile: { "form-5471-schedule-e": resolution },
    missingInputs: {
      "form-5471-schedule-e": resolution.value === true ? (totals?.waiting ?? []) : [],
    },
    form5471ScheduleE: totals,
  };
}
