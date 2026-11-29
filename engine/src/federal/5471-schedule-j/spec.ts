/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleJInfo } from "./resolveInfo.js";

export const form5471ScheduleJSpec = makeFormSpec({
  formId: "form-5471-schedule-j",
  shortId: "5471-schedule-j",
  displayName: "Schedule J (Form 5471)",
  relativeDir: "federal/5471-schedule-j",
  register,
  resolveInfo: resolve5471ScheduleJInfo,
  // One Schedule J per separate category of each corporation, then its TOTAL one (copies.ts), all three pages each.
  copies: {
    count: (info) => Math.max(1, info?.form5471ScheduleJ?.copies.length ?? 1),
    select: (info, index) => info && { ...info, form5471ScheduleJCopyIndex: index },
  },
});
