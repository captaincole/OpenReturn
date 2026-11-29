/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleG1Info } from "./resolveInfo.js";

export const form5471ScheduleG1Spec = makeFormSpec({
  formId: "form-5471-schedule-g-1",
  shortId: "5471-schedule-g-1",
  displayName: "Schedule G-1 (Form 5471)",
  relativeDir: "federal/5471-schedule-g-1",
  register,
  resolveInfo: resolve5471ScheduleG1Info,
  // One Schedule G-1 for each cost sharing arrangement of each foreign corporation (arrangements.ts).
  copies: {
    count: (info) => info?.form5471ScheduleG1?.copies.length ?? 1,
    select: (info, index) => info && { ...info, form5471ScheduleG1CopyIndex: index },
  },
});
