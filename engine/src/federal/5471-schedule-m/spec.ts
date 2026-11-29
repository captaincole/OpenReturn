/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleMInfo } from "./resolveInfo.js";

export const form5471ScheduleMSpec = makeFormSpec({
  formId: "form-5471-schedule-m",
  shortId: "5471-schedule-m",
  displayName: "Schedule M (Form 5471)",
  relativeDir: "federal/5471-schedule-m",
  register,
  resolveInfo: resolve5471ScheduleMInfo,
  // One Schedule M for each Form 5471 of a Category 4 filer (resolveInfo.ts), both pages each.
  copies: {
    count: (info) => info?.form5471ScheduleM?.length ?? 1,
    select: (info, index) => info && { ...info, form5471ScheduleMCopyIndex: index },
  },
});
