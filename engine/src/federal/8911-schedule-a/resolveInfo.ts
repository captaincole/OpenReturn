import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form8911MustFile } from "../8911/resolveInfo.js";
import type { Form8911ScheduleAFilingInfo } from "./filingInfo.js";
import { propertiesClaiming, refuelingSchedulesA } from "./properties.js";

const FORM_ID = "form-8911-schedule-a";

/*
 * Who files: "Complete a separate Schedule A (Form 8911) for each qualified
 * alternative fuel vehicle refueling property placed in service during the tax
 * year" (irs-8911-scha-face-2025::sec::face-header::b01; Form 8911 item A,
 * irs-8911-inst-2025::sec::specific-instructions-for-form::b01). So the
 * schedules file with Form 8911, one for each property that claims a part of
 * the credit. The explicit decision still wins. KNOWN GAP: when Form 8911
 * leaves the return after its lines settle (no credit on line 3 or line 10),
 * the schedules stay (QUESTIONS.md item 17).
 *
 * A Schedule A lists its property in missingInputs while a line 13 or 17
 * answer waits (its amounts), or a Part I answer: the location (line 3), the
 * date construction began (line 4), the census tract GEOID (line 6b).
 */
export function resolve8911ScheduleAInfo(inputs: ResolverInputs): Form8911ScheduleAFilingInfo {
  const properties =
    form8911MustFile(inputs).value === true ? propertiesClaiming(inputs.facts) : [];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8911_schedule_a",
    fallbacks: [
      {
        rule: `fallback: Form 8911 files with ${properties.length} refueling property item(s), one Schedule A each`,
        value: properties.length > 0,
        triggeredByFactKeys: properties.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM_ID]: [] } };
  const schedules = refuelingSchedulesA(inputs.facts);
  const waiting = schedules.filter((sheet) => sheet.amountsWait || sheet.detailsWait);
  return {
    ...filed,
    missingInputs: { [FORM_ID]: waiting.map((sheet) => sheet.factKey) },
    refuelingSchedulesA: schedules,
  };
}
