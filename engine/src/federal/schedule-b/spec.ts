/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleBInfo } from "./resolveInfo.js";

export const scheduleBSpec = makeFormSpec({
  formId: "schedule-b",
  shortId: "schedule-b",
  displayName: "Schedule B",
  relativeDir: "federal/schedule-b",
  register,
  resolveInfo: resolveScheduleBInfo,
});
