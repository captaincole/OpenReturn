/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleRdpInfo } from "./resolveInfo.js";

export const scheduleRdpSpec = makeFormSpec({
  formId: "schedule-rdp",
  shortId: "schedule-rdp",
  displayName: "Schedule RDP",
  relativeDir: "state/ca/schedule-rdp",
  register,
  resolveInfo: resolveScheduleRdpInfo,
});
