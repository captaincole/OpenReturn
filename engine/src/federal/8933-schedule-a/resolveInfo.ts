import { getCarbonOxideStorageOwnerFacts } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { resolveScheduleFiling } from "../8933/scheduleFiling.js";
import { scheduleACopies } from "./copies.js";
import type { Form8933ScheduleAFilingInfo } from "./filingInfo.js";

/*
 * Who files: "Use Schedule A (Form 8933) if you're the owner (or one of the
 * owners) of the geological disposal site or the EOR project at which
 * captured qualified carbon oxide was injected during the year"
 * (irs-8933-inst-2025::sec::schedule-a-disposal-or-enhanced-oil-recovery::b01),
 * one for each supplier: one Schedule A fact each.
 */
export function resolve8933ScheduleAInfo(inputs: ResolverInputs): Form8933ScheduleAFilingInfo {
  const { info, copies } = resolveScheduleFiling(inputs, {
    formId: "form-8933-schedule-a",
    explicitKey: "decisions.scope.must_file_8933_schedule_a",
    what: "disposal site or EOR project supplier(s) of the taxpayer's",
    factKeys: getCarbonOxideStorageOwnerFacts(inputs.facts).map((fact) => fact.key),
    copies: () => scheduleACopies(inputs),
  });
  return { ...info, form8933ScheduleACopies: copies };
}
