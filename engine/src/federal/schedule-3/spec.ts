/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveSchedule3Info } from "./resolveInfo.js";

export const schedule3Spec = makeFormSpec({
  formId: "schedule-3",
  shortId: "schedule-3",
  displayName: "Schedule 3",
  relativeDir: "federal/schedule-3",
  register,
  resolveInfo: resolveSchedule3Info,
});
