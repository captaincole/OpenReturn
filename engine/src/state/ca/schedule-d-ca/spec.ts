/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleDCaInfo } from "./resolveInfo.js";

/* Schedule D (540) feeds Schedule CA line 7a columns B and C. */
export const scheduleDCaSpec = makeFormSpec({
  formId: "schedule-d-ca",
  shortId: "schedule-d-ca",
  displayName: "Schedule D (540)",
  relativeDir: "state/ca/schedule-d-ca",
  register,
  resolveInfo: resolveScheduleDCaInfo,
});
