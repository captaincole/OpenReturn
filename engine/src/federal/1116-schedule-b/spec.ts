/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1116ScheduleBInfo } from "./resolveInfo.js";

export const form1116ScheduleBSpec = makeFormSpec({
  formId: "form-1116-schedule-b",
  shortId: "1116-schedule-b",
  displayName: "Schedule B (Form 1116)",
  relativeDir: "federal/1116-schedule-b",
  register,
  resolveInfo: resolve1116ScheduleBInfo,
});
