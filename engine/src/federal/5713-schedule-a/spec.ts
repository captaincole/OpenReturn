/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5713ScheduleAInfo } from "./resolveInfo.js";

export const form5713ScheduleASpec = makeFormSpec({
  formId: "form-5713-schedule-a",
  shortId: "5713-schedule-a",
  displayName: "Schedule A (Form 5713)",
  relativeDir: "federal/5713-schedule-a",
  register,
  resolveInfo: resolve5713ScheduleAInfo,
});
