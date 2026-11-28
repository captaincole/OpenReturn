import { getCarbonOxideElectionFacts } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleECopies } from "./copies.js";
import type { Form8933ScheduleEFilingInfo } from "./filingInfo.js";

/*
 * Who files: the electing taxpayer, "by filing a Schedule E (Form 8933)"
 * (irs-8933-inst-2025::sec::section-45q-f-3-b-election::b02), and the credit
 * claimant, who attaches "A copy of the electing taxpayer's Schedule E (Form
 * 8933)" (section-45q-f-3-b-election::b05): one for each election fact.
 */
export function resolve8933ScheduleEInfo(inputs: ResolverInputs): Form8933ScheduleEFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-e",
    explicitKey: "decisions.scope.must_file_8933_schedule_e",
    what: "section 45Q(f)(3)(B) election(s) made or received",
    factKeys: getCarbonOxideElectionFacts(inputs.facts).map((fact) => fact.key),
    copies: () => scheduleECopies(inputs),
  });
  return { ...info, form8933ScheduleECopies: copies };
}
