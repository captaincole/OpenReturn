import type { ResolverInputs } from "../../resolverInputs.js";
import { recaptureEvents } from "../8933/recapture.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleDCopies } from "./copies.js";
import type { Form8933ScheduleDFilingInfo } from "./filingInfo.js";

/*
 * Who files: "If a recapture event occurs during a project's recapture period
 * and you have claimed a credit for that project, you must report ... on
 * Schedule D (Form 8933)" (irs-8933-inst-2025::sec::apprenticeship-requirements::b03),
 * one for each supplier of each event with line 5 above zero.
 */
export function resolve8933ScheduleDInfo(inputs: ResolverInputs): Form8933ScheduleDFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-d",
    explicitKey: "decisions.scope.must_file_8933_schedule_d",
    what: "carbon oxide recapture event(s)",
    factKeys: recaptureEvents(inputs).map((fact) => fact.key),
    copies: () => scheduleDCopies(inputs),
  });
  return { ...info, form8933ScheduleDCopies: copies };
}
