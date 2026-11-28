/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveSchedule8812Info } from "./resolveInfo.js";

export const schedule8812Spec = makeFormSpec({
  formId: "schedule-8812",
  shortId: "schedule-8812",
  displayName: "Schedule 8812",
  relativeDir: "federal/schedule-8812",
  register,
  resolveInfo: resolveSchedule8812Info,
});
