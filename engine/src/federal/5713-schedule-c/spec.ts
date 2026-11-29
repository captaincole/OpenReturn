/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5713ScheduleCInfo } from "./resolveInfo.js";

export const form5713ScheduleCSpec = makeFormSpec({
  formId: "form-5713-schedule-c",
  shortId: "5713-schedule-c",
  displayName: "Schedule C (Form 5713)",
  relativeDir: "federal/5713-schedule-c",
  register,
  resolveInfo: resolve5713ScheduleCInfo,
});
