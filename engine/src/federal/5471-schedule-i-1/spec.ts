/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleI1Info } from "./resolveInfo.js";

export const form5471ScheduleI1Spec = makeFormSpec({
  formId: "form-5471-schedule-i-1",
  shortId: "5471-schedule-i-1",
  displayName: "Schedule I-1 (Form 5471)",
  relativeDir: "federal/5471-schedule-i-1",
  register,
  resolveInfo: resolve5471ScheduleI1Info,
});
