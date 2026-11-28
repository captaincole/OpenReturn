/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8936ScheduleAInfo } from "./resolveInfo.js";

export const form8936ScheduleASpec = makeFormSpec({
  formId: "form-8936-schedule-a",
  shortId: "8936-schedule-a",
  displayName: "Schedule A (Form 8936)",
  relativeDir: "federal/8936-schedule-a",
  register,
  resolveInfo: resolve8936ScheduleAInfo,
  /* "Complete a separate Schedule A (Form 8936) for each clean vehicle placed in service" (8936-schedule-a/resolveInfo.ts). */
  copies: {
    count: (info) => Math.max(1, info?.cleanVehicles?.length ?? 1),
    select: (info, index) => info && { ...info, form8936ScheduleACopyIndex: index },
  },
});
