/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleRInfo } from "./resolveInfo.js";
import { scheduleRLinesVerdict } from "./whoFilesByLines.js";

export const scheduleRSpec = makeFormSpec({
  formId: "schedule-r",
  shortId: "schedule-r",
  displayName: "Schedule R",
  relativeDir: "federal/schedule-r",
  register,
  resolveInfo: resolveScheduleRInfo,
  filesWhenItsLines: scheduleRLinesVerdict,
});
