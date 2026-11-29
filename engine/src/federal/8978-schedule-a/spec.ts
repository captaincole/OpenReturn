/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8978ScheduleAInfo } from "./resolveInfo.js";

export const form8978ScheduleASpec = makeFormSpec({
  formId: "form-8978-schedule-a",
  shortId: "8978-schedule-a",
  displayName: "Schedule A (Form 8978)",
  relativeDir: "federal/8978-schedule-a",
  register,
  resolveInfo: resolve8978ScheduleAInfo,
});
