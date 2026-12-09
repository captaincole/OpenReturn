import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { scheduleOTotals } from "./copies.js";
import type { Form5471ScheduleOFilingInfo } from "./filingInfo.js";

/*
 * Who files: "Every U.S. citizen or resident described in Category 2 must
 * complete Part I. Every U.S. person described in Category 3 must complete
 * Part II" (irs-5471-inst-2025::sec::schedule-o::b01), one Schedule O for
 * each foreign corporation (copies.ts). The schedule is attached to Form 5471
 * ("Attach to Form 5471", irs-5471-scho-face-2025::sec::face-header::b01), so
 * it does not file when Form 5471 is decided not to. The explicit decision
 * still wins. The form lists the part fact of each copy that waits.
 */
export function resolve5471ScheduleOInfo(inputs: ResolverInputs): Form5471ScheduleOFilingInfo {
  const totals = scheduleOTotals(inputs);
  const form5471DecidedOff = inputs.decisionByKey.get("decisions.scope.must_file_5471") === false;
  const copies = form5471DecidedOff ? [] : (totals?.copies ?? []);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_o",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} Form 5471 cop(ies) for which the filer is in Category 2 or 3, or Item D (final return) is checked`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.corporation.key),
      },
    ],
  });
  const waiting = copies.filter((copy) => copy.waiting).map((copy) => copy.key);
  return {
    mustFile: { "form-5471-schedule-o": resolution },
    missingInputs: { "form-5471-schedule-o": resolution.value === true ? waiting : [] },
    form5471ScheduleO: totals === undefined ? undefined : { copies },
  };
}
