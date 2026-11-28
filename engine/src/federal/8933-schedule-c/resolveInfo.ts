import type { ResolverInputs } from "../../resolverInputs.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleCCopies, scheduleCFactKeys } from "./copies.js";
import type { Form8933ScheduleCFilingInfo } from "./filingInfo.js";

/* Who files: the operator of an EOR project (irs-8933-inst-2025::sec::schedule-c-enhanced-oil-recovery-operator::b01), one for each project. */
export function resolve8933ScheduleCInfo(inputs: ResolverInputs): Form8933ScheduleCFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-c",
    explicitKey: "decisions.scope.must_file_8933_schedule_c",
    what: "EOR project(s) the taxpayer operates",
    factKeys: scheduleCFactKeys(inputs),
    copies: () => scheduleCCopies(inputs),
  });
  return { ...info, form8933ScheduleCCopies: copies };
}
