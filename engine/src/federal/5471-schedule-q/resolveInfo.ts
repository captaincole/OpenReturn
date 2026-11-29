import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form5471ScheduleQTotals } from "./copies.js";
import type { Form5471ScheduleQFilingInfo } from "./filingInfo.js";

const FORM_5471_DECISION = "decisions.scope.must_file_5471";

/*
 * Who files: a Form 5471 filer in Category 4, 5a or 5b, "to report the CFC's
 * income, deductions, taxes, and assets by CFC income groups"
 * (irs-5471-inst-2025::sec::schedule-q::b01; the chart on page 8,
 * ::schedule-a::b01). Schedule Q is attached to Form 5471, so a decision that
 * Form 5471 does not file turns it off too. The explicit decision still wins.
 * The form lists the Schedule Q fact of each corporation that still needs an
 * answer: the fact itself, or line B or C of a stated Schedule Q.
 */
export function resolve5471ScheduleQInfo(inputs: ResolverInputs): Form5471ScheduleQFilingInfo {
  const totals = form5471ScheduleQTotals(inputs);
  const copies = totals?.copies ?? [];
  const parentOff = inputs.decisionByKey.get(FORM_5471_DECISION) === false;
  const corporationKeys = [...new Set(copies.map((copy) => copy.corporation.key))];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_q",
    fallbacks: [
      {
        rule: `fallback: ${corporationKeys.length} foreign corporation(s) whose Form 5471 completes Schedule Q (Category 4, 5a or 5b)`,
        value: copies.length > 0 && !parentOff,
        triggeredByFactKeys: corporationKeys,
      },
    ],
  });
  const waiting = [...new Set(copies.filter((copy) => copy.waits).map((copy) => copy.factKey))];
  return {
    mustFile: { "form-5471-schedule-q": resolution },
    missingInputs: { "form-5471-schedule-q": resolution.value === true ? waiting : [] },
    form5471ScheduleQ: totals,
  };
}
