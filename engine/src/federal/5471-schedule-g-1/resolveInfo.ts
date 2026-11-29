import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { scheduleG1Totals } from "./arrangements.js";
import type { Form5471ScheduleG1FilingInfo } from "./filingInfo.js";

/*
 * Who files: a Form 5471 filer whose foreign corporation was a controlled
 * participant in a cost sharing arrangement during the tax year, one schedule
 * for each arrangement (irs-5471-inst-2025::sec::schedule-g-1::b01). Form 5471
 * Schedule G question 7 answered "Yes" asks for it (arrangements.ts). The
 * explicit decision still wins. The form lists the part fact of each
 * corporation whose arrangements are missing or incomplete.
 */
export function resolve5471ScheduleG1Info(inputs: ResolverInputs): Form5471ScheduleG1FilingInfo {
  const totals = scheduleG1Totals(inputs);
  const copies = totals?.copies ?? [];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_g_1",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} cost sharing arrangement schedule(s) asked for by Form 5471 Schedule G question 7`,
        value: copies.length > 0,
        triggeredByFactKeys: [...new Set(copies.map((copy) => copy.corporation.key))],
      },
    ],
  });
  return {
    mustFile: { "form-5471-schedule-g-1": resolution },
    missingInputs: {
      "form-5471-schedule-g-1": resolution.value === true ? (totals?.waiting ?? []) : [],
    },
    form5471ScheduleG1: totals,
  };
}
