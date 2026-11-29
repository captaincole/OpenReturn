/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8858ScheduleMInfo } from "./resolveInfo.js";

export const form8858ScheduleMSpec = makeFormSpec({
  formId: "form-8858-schedule-m",
  shortId: "8858-schedule-m",
  displayName: "Schedule M (Form 8858)",
  relativeDir: "federal/8858-schedule-m",
  register,
  resolveInfo: resolve8858ScheduleMInfo,
});
