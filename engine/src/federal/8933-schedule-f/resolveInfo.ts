import type { ResolverInputs } from "../../resolverInputs.js";
import { filedUtilizationFacts } from "../8933/certifications.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleFCopies } from "./copies.js";
import type { Form8933ScheduleFFilingInfo } from "./filingInfo.js";

/*
 * Who files: the owner of a utilization facility with an IRS LCA approval
 * letter (irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01;
 * irs-8933-schf-face-2025::sec::face-part-i-2::b03), one for each Part III
 * supplier of each facility. A facility waits while its line 11 or binding
 * contract answer is missing: the facility fact is listed again.
 */
export function resolve8933ScheduleFInfo(inputs: ResolverInputs): Form8933ScheduleFFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-f",
    explicitKey: "decisions.scope.must_file_8933_schedule_f",
    what: "carbon oxide utilization facilit(ies) of the taxpayer's",
    factKeys: filedUtilizationFacts(inputs).map((fact) => fact.key),
    copies: () => scheduleFCopies(inputs),
  });
  return { ...info, form8933ScheduleFCopies: copies };
}
