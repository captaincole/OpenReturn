import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form5471ScheduleHCopies } from "./corporations.js";
import type { Form5471ScheduleHFilingInfo } from "./filingInfo.js";

/*
 * Who files: a Category 4 or 5a filer of Form 5471 completes separate
 * Schedule H for the corporation, to report its current earnings and profits
 * (irs-5471-inst-2025::sec::schedule-h::b01; the chart, ::schedule-a::b01).
 * One copy per Form 5471 that completes it (corporations.ts). The explicit
 * decision still wins. The form lists the fact each copy still waits for.
 */
export function resolve5471ScheduleHInfo(inputs: ResolverInputs): Form5471ScheduleHFilingInfo {
  const copies = form5471ScheduleHCopies(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_h",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} Form 5471 copy(ies) of a Category 4 or 5a filer`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.form5471.key),
      },
    ],
  });
  const waiting = [...new Set(copies.flatMap((copy) => copy.waitingFor))];
  return {
    mustFile: { "form-5471-schedule-h": resolution },
    missingInputs: { "form-5471-schedule-h": resolution.value === true ? waiting : [] },
    form5471ScheduleH: copies.length > 0 ? copies : undefined,
  };
}
