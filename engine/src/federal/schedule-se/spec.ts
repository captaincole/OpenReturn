/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleSEInfo } from "./resolveInfo.js";

export const scheduleSESpec = makeFormSpec({
  formId: "schedule-se",
  shortId: "schedule-se",
  displayName: "Schedule SE",
  relativeDir: "federal/schedule-se",
  register,
  resolveInfo: resolveScheduleSEInfo,
});
