/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1116ScheduleCInfo } from "./resolveInfo.js";

export const form1116ScheduleCSpec = makeFormSpec({
  formId: "form-1116-schedule-c",
  shortId: "1116-schedule-c",
  displayName: "Schedule C (Form 1116)",
  relativeDir: "federal/1116-schedule-c",
  register,
  resolveInfo: resolve1116ScheduleCInfo,
});
