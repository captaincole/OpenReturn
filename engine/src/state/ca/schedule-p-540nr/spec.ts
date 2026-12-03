/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleP540NRInfo } from "./resolveInfo.js";
import { scheduleP540NRLinesVerdict } from "./whoFilesByLines.js";

export const scheduleP540NRSpec = makeFormSpec({
  formId: "schedule-p-540nr",
  shortId: "schedule-p-540nr",
  displayName: "Schedule P (540NR)",
  relativeDir: "state/ca/schedule-p-540nr",
  register,
  resolveInfo: resolveScheduleP540NRInfo,
  // Who must file: AMT, a Section A1 credit, or the two adjustment tests (whoFilesByLines.ts).
  filesWhenItsLines: scheduleP540NRLinesVerdict,
});
