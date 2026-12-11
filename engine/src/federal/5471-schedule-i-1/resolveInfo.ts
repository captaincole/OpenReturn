import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals } from "../5471/corporations.js";
import { requiresScheduleI1, scheduleI1Copies } from "./copies.js";
import type { Form5471ScheduleI1FilingInfo } from "./filingInfo.js";

const EXPLICIT_KEY = "decisions.scope.must_file_5471_schedule_i_1";
/* "Attach to Form 5471" (the form's header): an explicit no to Form 5471 leaves no copy to attach to. */
const FORM_5471_KEY = "decisions.scope.must_file_5471";

const WITHOUT_FORM_5471 =
  "Schedule I-1 (Form 5471) files by its own decision while Form 5471 is decided off: the schedule is attached to Form 5471 (irs-5471-schi1-face-2025::sec::face-page-1::b01), and without Form 5471 there is no copy to attach it to.";

/*
 * Who files: "This schedule is used to report information determined at the
 * CFC level with respect to amounts used in the determination of income
 * inclusions by U.S. shareholders under section 951A"
 * (irs-5471-inst-2025::sec::schedule-i-1::b01). It is attached to each Form
 * 5471 whose filer is in Category 4, 5a, 5b or 5c (the chart on page 8,
 * ::schedule-a::b01; copies.ts). The explicit decision still wins. A copy
 * whose answers are not stated keeps its part fact in missingInputs, and its
 * lines stay blank.
 */
export function resolve5471ScheduleI1Info(inputs: ResolverInputs): Form5471ScheduleI1FilingInfo {
  const totals = form5471Totals(inputs);
  const form5471Declined = inputs.decisionByKey.get(FORM_5471_KEY) === false;
  const required = form5471Declined
    ? []
    : (totals?.copies ?? []).filter((copy) => requiresScheduleI1(copy.fact));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: EXPLICIT_KEY,
    fallbacks: [
      {
        rule: `fallback: ${required.length} Form 5471 copy(ies) whose filer is in Category 4, 5a, 5b or 5c`,
        value: required.length > 0,
        triggeredByFactKeys: required.map((copy) => copy.key),
      },
    ],
  });
  const files = mustFile.value === true;
  if (files && form5471Declined) {
    return {
      mustFile: { "form-5471-schedule-i-1": mustFile },
      missingInputs: { "form-5471-schedule-i-1": [] },
      form5471ScheduleI1Gap: WITHOUT_FORM_5471,
    };
  }
  const copies = files ? scheduleI1Copies(inputs, totals, true) : undefined;
  // A copy waits for its own answers, and line 7 for a Schedule E answer of a tax at its payment-date rate.
  const waiting = (copies ?? []).flatMap((copy) => {
    if (copy.answers === undefined) return [copy.key];
    return copy.line7WaitsFor ?? [];
  });
  return {
    mustFile: { "form-5471-schedule-i-1": mustFile },
    missingInputs: { "form-5471-schedule-i-1": waiting },
    form5471ScheduleI1: copies,
  };
}
