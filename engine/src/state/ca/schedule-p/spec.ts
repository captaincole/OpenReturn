/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveSchedulePInfo } from "./resolveInfo.js";
import { schedulePLinesVerdict } from "./whoFilesByLines.js";

export const schedulePSpec = makeFormSpec({
  formId: "schedule-p",
  shortId: "schedule-p",
  displayName: "Schedule P (540)",
  relativeDir: "state/ca/schedule-p",
  register,
  resolveInfo: resolveSchedulePInfo,
  // Who must file: AMT owed, a Section A1 credit, or the two adjustment tests (whoFilesByLines.ts).
  filesWhenItsLines: schedulePLinesVerdict,
});
