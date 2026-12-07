import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve8992ScheduleAInfo } from "../8992-schedule-a/resolveInfo.js";
import { scheduleARowSources } from "../8992-schedule-a/sources.js";
import type { Form8992FilingInfo } from "./filingInfo.js";
import { form8992Lines } from "./lines.js";

const FORM_ID = "form-8992";
const SCHEDULE_A_ID = "form-8992-schedule-a";
const MUST_FILE_KEY = "decisions.scope.must_file_8992";
const SCHEDULE_A_MUST_FILE_KEY = "decisions.scope.must_file_8992_schedule_a";

const WITHOUT_SCHEDULE_A =
  "Schedule A (Form 8992) is decided off: a U.S. shareholder that is not in a U.S. consolidated group figures every line of Form 8992 from Schedule A (irs-8992-inst-2025::sec::specific-instructions::b01), and the engine does not compute Schedule B (a consolidated group).";

/*
 * Who files: "U.S. shareholders who own (within the meaning of section 958(a))
 * stock in a CFC are required to include GILTI in gross income. Form 8992 is
 * used by a U.S. shareholder to calculate the amount of the GILTI inclusion"
 * (irs-8992-inst-2025::sec::general-instructions::b01; ::who-must-file::b01).
 * The filer here is an individual. It files by its decision; else when a CFC's
 * tested items are stated (cfc_tested_item.*, one Schedule A row each), or
 * its Schedule I-1 answers with the filer in Category 4, 5a or 5b owning
 * section 958(a) stock (8992-schedule-a/sources.ts); else
 * when Schedule A files by its own decision, since "Form 8992 and Schedule A
 * (Form 8992)" are attached together (::when-and-where-to-file::b01).
 *
 * Its lines come from Schedule A's figures (federal/8992-schedule-a), so it
 * waits for the answers Schedule A waits for and lists them too.
 */
export function resolve8992Info(inputs: ResolverInputs): Form8992FilingInfo {
  const rows = scheduleARowSources(inputs);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "a U.S. shareholder states a CFC's tested items, or a Category 4, 5a or 5b filer owning section 958(a) stock its Schedule I-1 answers: Form 8992 figures the GILTI inclusion (general-instructions::b01, who-must-file::b01)",
        value: rows.length > 0,
        triggeredByFactKeys: rows.flatMap((row) => row.triggerKeys),
      },
      {
        rule: "Schedule A (Form 8992) files, and it is attached to Form 8992 (when-and-where-to-file::b01)",
        value: inputs.decisionByKey.get(SCHEDULE_A_MUST_FILE_KEY) === true,
        triggeredByDecisionKeys: [SCHEDULE_A_MUST_FILE_KEY],
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM_ID]: [] } };
  const scheduleA = resolve8992ScheduleAInfo(inputs);
  const waiting = scheduleA.missingInputs?.[SCHEDULE_A_ID] ?? [];
  const missingInputs = { [FORM_ID]: waiting };
  if (scheduleA.mustFile?.[SCHEDULE_A_ID]?.value !== true) {
    return { ...filed, missingInputs, form8992Gap: WITHOUT_SCHEDULE_A };
  }
  if (scheduleA.form8992ScheduleAGap !== undefined) {
    return { ...filed, missingInputs, form8992Gap: scheduleA.form8992ScheduleAGap };
  }
  const figures = scheduleA.form8992ScheduleA;
  if (figures === undefined) return { ...filed, missingInputs };
  return {
    ...filed,
    missingInputs,
    form8992Figures: { shareholder: figures.shareholder, lines: form8992Lines(figures) },
  };
}
