/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleDInfo } from "./resolveInfo.js";

export const scheduleDSpec = makeFormSpec({
  formId: "schedule-d",
  shortId: "schedule-d",
  displayName: "Schedule D",
  relativeDir: "federal/schedule-d",
  register,
  resolveInfo: resolveScheduleDInfo,
});
