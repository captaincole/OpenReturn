/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { resolveScheduleCaInfo } from "../../../filingInfoResolvers.js";
import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";

export const scheduleCaSpec = makeFormSpec({
  formId: "schedule-ca",
  shortId: "schedule-ca",
  displayName: "Schedule CA (540)",
  relativeDir: "state/ca/schedule-ca",
  register,
  resolveInfo: resolveScheduleCaInfo,
});
