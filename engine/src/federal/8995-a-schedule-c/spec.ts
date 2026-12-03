/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8995AScheduleCInfo } from "./resolveInfo.js";
import { scheduleCLinesVerdict } from "./whoFilesByLines.js";

export const form8995AScheduleCSpec = makeFormSpec({
  formId: "form-8995-a-schedule-c",
  shortId: "8995-a-schedule-c",
  displayName: "Schedule C (Form 8995-A)",
  relativeDir: "federal/8995-a-schedule-c",
  register,
  resolveInfo: resolve8995AScheduleCInfo,
  // A business with a profit can have a QBI loss: line 3 above 0 (whoFilesByLines.ts).
  filesWhenItsLines: scheduleCLinesVerdict,
});
