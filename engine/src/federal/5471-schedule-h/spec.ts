/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleHInfo } from "./resolveInfo.js";

export const form5471ScheduleHSpec = makeFormSpec({
  formId: "form-5471-schedule-h",
  shortId: "5471-schedule-h",
  displayName: "Schedule H (Form 5471)",
  relativeDir: "federal/5471-schedule-h",
  register,
  resolveInfo: resolve5471ScheduleHInfo,
  // One separate Schedule H for each Form 5471 that completes it (corporations.ts).
  copies: {
    count: (info) => info?.form5471ScheduleH?.length ?? 1,
    select: (info, index) => info && { ...info, form5471ScheduleHCopyIndex: index },
  },
});
