import { getCarbonOxideUtilizationFacts } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleFCopies } from "./copies.js";
import type { Form8933ScheduleFFilingInfo } from "./filingInfo.js";

/*
 * Who files: the owner of a utilization facility (irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01),
 * one for each Part III supplier of each facility. A facility waits while its
 * line 11 answer is missing (line 8 column (h) below 25,000 metric tons): the
 * facility fact is listed again.
 */
export function resolve8933ScheduleFInfo(inputs: ResolverInputs): Form8933ScheduleFFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-f",
    explicitKey: "decisions.scope.must_file_8933_schedule_f",
    what: "carbon oxide utilization facilit(ies) of the taxpayer's",
    factKeys: getCarbonOxideUtilizationFacts(inputs.facts).map((fact) => fact.key),
    copies: () => scheduleFCopies(inputs),
  });
  return { ...info, form8933ScheduleFCopies: copies };
}
