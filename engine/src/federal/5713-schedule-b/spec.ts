/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5713ScheduleBInfo } from "./resolveInfo.js";

export const form5713ScheduleBSpec = makeFormSpec({
  formId: "form-5713-schedule-b",
  shortId: "5713-schedule-b",
  displayName: "Schedule B (Form 5713)",
  relativeDir: "federal/5713-schedule-b",
  register,
  resolveInfo: resolve5713ScheduleBInfo,
});
