/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleI1Info } from "./resolveInfo.js";

export const form5471ScheduleI1Spec = makeFormSpec({
  formId: "form-5471-schedule-i-1",
  shortId: "5471-schedule-i-1",
  displayName: "Schedule I-1 (Form 5471)",
  relativeDir: "federal/5471-schedule-i-1",
  register,
  resolveInfo: resolve5471ScheduleI1Info,
  // One Schedule I-1 for each Form 5471 copy whose filer categories complete it (copies.ts).
  copies: {
    count: (info) => Math.max(1, info?.form5471ScheduleI1?.length ?? 1),
    select: (info, index) => info && { ...info, form5471ScheduleI1CopyIndex: index },
  },
});
