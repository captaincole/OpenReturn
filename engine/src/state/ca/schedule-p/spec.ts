/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveSchedulePInfo } from "./resolveInfo.js";

export const schedulePSpec = makeFormSpec({
  formId: "schedule-p",
  shortId: "schedule-p",
  displayName: "Schedule P (540)",
  relativeDir: "state/ca/schedule-p",
  register,
  resolveInfo: resolveSchedulePInfo,
});
