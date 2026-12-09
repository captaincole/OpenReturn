import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { cfcBoycottSubpartFGuard } from "../5713-schedule-c/family.js";
import { form5471Totals } from "./corporations.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import { scheduleILine6ByCorporation } from "./scheduleILine6.js";

/*
 * Who files (irs-5471-inst-2025::sec::who-must-file::b01): "all U.S. persons
 * described in Categories of Filers", one Form 5471 for each foreign
 * corporation. A foreign corporation fact with a category files its copy
 * (corporations.ts); the category's exceptions are the filer's answer, so a
 * corporation whose every category is excepted states no category. The
 * explicit decision still wins. The form lists the fact of each copy whose
 * required schedules still need an answer.
 */
export function resolve5471Info(inputs: ResolverInputs): Form5471FilingInfo {
  const totals = form5471Totals(inputs);
  const copies = totals?.copies ?? [];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} foreign corporation(s) for which the filer is in a category of filer`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.key),
      },
    ],
  });
  const waiting = copies.filter((copy) => copy.needs.length > 0).map((copy) => copy.key);
  return {
    mustFile: { "form-5471": resolution },
    missingInputs: { "form-5471": resolution.value === true ? waiting : [] },
    form5471: totals,
    form5471ScheduleILine6: scheduleILine6ByCorporation(inputs, totals),
    form5471BoycottSubpartFGap: cfcBoycottSubpartFGuard(inputs),
  };
}
