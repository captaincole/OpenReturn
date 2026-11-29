/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleRInfo } from "./resolveInfo.js";

export const form5471ScheduleRSpec = makeFormSpec({
  formId: "form-5471-schedule-r",
  shortId: "5471-schedule-r",
  displayName: "Schedule R (Form 5471)",
  relativeDir: "federal/5471-schedule-r",
  register,
  resolveInfo: resolve5471ScheduleRInfo,
  // One page per 24 rows of each corporation whose Form 5471 completes Schedule R (distributions.ts).
  copies: {
    count: (info) => Math.max(1, info?.form5471ScheduleR?.pages.length ?? 0),
    select: (info, index) => info && { ...info, form5471ScheduleRPageIndex: index },
  },
});
