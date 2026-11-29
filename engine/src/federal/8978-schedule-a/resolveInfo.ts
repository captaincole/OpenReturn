import { makePartnerAdjustmentYearFactKey } from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve8978Info } from "../8978/resolveInfo.js";
import type { Form8978ScheduleAFilingInfo } from "./filingInfo.js";
import { pagesOf } from "./pages.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8978_schedule_a";

const NO_FORM_8978 =
  "Schedule A (Form 8978) files by decision, but no Form 8978 files: no Form 8986 furnished in 2025 lists the adjustments.";

/*
 * Who files: every partner who files Form 8978. "Partners ... use Form 8978
 * and Schedule A (Form 8978) to report adjustments shown on Forms 8986"
 * (irs-8978-inst-2025::sec::purpose-of-this-form::b01), and "Include a
 * Schedule A for each Form 8978"
 * (::example-3-completing-forms-8978-and-schedules-a-for::b03). The explicit
 * decision still wins. The schedule lists the rows of Form 8978's plan, so a
 * gap there is a gap here. A column whose year fact is missing waits for it:
 * the partner-level amounts of that year are not known.
 */
export function resolve8978ScheduleAInfo(inputs: ResolverInputs): Form8978ScheduleAFilingInfo {
  const parent = resolve8978Info(inputs);
  const parentFiles = parent.mustFile?.["form-8978"];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: Form 8978 files, and each Form 8978 has its Schedule A",
        value: parentFiles?.value === true,
        triggeredByFactKeys: parentFiles?.derivation?.triggeredByFactKeys,
        triggeredByDecisionKeys: parentFiles?.derivation?.triggeredByDecisionKeys,
      },
    ],
  });
  const filed = { mustFile: { "form-8978-schedule-a": mustFile } };
  if (mustFile.value !== true) return filed;
  const plan = parent.form8978;
  if (plan === undefined) return { ...filed, form8978ScheduleA: { pages: [], gap: NO_FORM_8978 } };
  if (plan.gap !== undefined) return { ...filed, form8978ScheduleA: { pages: [], gap: plan.gap } };
  const waiting = plan.copies
    .flatMap((copy) => copy.columns)
    .filter((column) => !column.rowsComplete)
    .map((column) => makePartnerAdjustmentYearFactKey(column.taxYear));
  return {
    ...filed,
    form8978ScheduleA: { pages: plan.copies.flatMap(pagesOf) },
    missingInputs: {
      "form-8978-schedule-a": missingInputs(
        Object.fromEntries(waiting.map((key) => [key, undefined])),
      ),
    },
  };
}
