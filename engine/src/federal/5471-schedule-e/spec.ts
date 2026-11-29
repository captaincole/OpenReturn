/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleEInfo } from "./resolveInfo.js";

export const form5471ScheduleESpec = makeFormSpec({
  formId: "form-5471-schedule-e",
  shortId: "5471-schedule-e",
  displayName: "Schedule E (Form 5471)",
  relativeDir: "federal/5471-schedule-e",
  register,
  resolveInfo: resolve5471ScheduleEInfo,
});
