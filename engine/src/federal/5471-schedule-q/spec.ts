/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleQInfo } from "./resolveInfo.js";

export const form5471ScheduleQSpec = makeFormSpec({
  formId: "form-5471-schedule-q",
  shortId: "5471-schedule-q",
  displayName: "Schedule Q (Form 5471)",
  relativeDir: "federal/5471-schedule-q",
  register,
  resolveInfo: resolve5471ScheduleQInfo,
  // One Schedule Q for each stated schedule of each corporation, then its TOTAL (copies.ts), all four pages each.
  copies: {
    count: (info) => info?.form5471ScheduleQ?.copies.length ?? 1,
    select: (info, index) => info && { ...info, form5471ScheduleQCopyIndex: index },
  },
});
