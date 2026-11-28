import type { ResolverInputs } from "../../resolverInputs.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleBCopies, scheduleBFactKeys } from "./copies.js";
import type { Form8933ScheduleBFilingInfo } from "./filingInfo.js";

/* Who files: the operator of a geological disposal site (irs-8933-inst-2025::sec::schedule-b-disposal-operator-certification::b01), one for each site. */
export function resolve8933ScheduleBInfo(inputs: ResolverInputs): Form8933ScheduleBFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-b",
    explicitKey: "decisions.scope.must_file_8933_schedule_b",
    what: "geological disposal site(s) the taxpayer operates",
    factKeys: scheduleBFactKeys(inputs),
    copies: () => scheduleBCopies(inputs),
  });
  return { ...info, form8933ScheduleBCopies: copies };
}
