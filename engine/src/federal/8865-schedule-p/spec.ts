/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865SchedulePInfo } from "./resolveInfo.js";

export const form8865SchedulePSpec = makeFormSpec({
  formId: "form-8865-schedule-p",
  shortId: "8865-schedule-p",
  displayName: "Schedule P (Form 8865)",
  relativeDir: "federal/8865-schedule-p",
  register,
  resolveInfo: resolve8865SchedulePInfo,
});
