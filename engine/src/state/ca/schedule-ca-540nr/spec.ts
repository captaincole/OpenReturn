/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleCa540NRInfo } from "./resolveInfo.js";

export const scheduleCa540NRSpec = makeFormSpec({
  formId: "schedule-ca-540nr",
  shortId: "schedule-ca-540nr",
  displayName: "Schedule CA (540NR)",
  relativeDir: "state/ca/schedule-ca-540nr",
  register,
  resolveInfo: resolveScheduleCa540NRInfo,
});
