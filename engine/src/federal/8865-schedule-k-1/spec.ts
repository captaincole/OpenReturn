/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865ScheduleK1Info } from "./resolveInfo.js";

export const form8865ScheduleK1Spec = makeFormSpec({
  formId: "form-8865-schedule-k-1",
  shortId: "8865-schedule-k-1",
  displayName: "Schedule K-1 (Form 8865)",
  relativeDir: "federal/8865-schedule-k-1",
  register,
  resolveInfo: resolve8865ScheduleK1Info,
  // One K-1 for each partner the filer completes one for, in each partnership (resolveInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8865ScheduleK1Copies?.length ?? 0),
    select: (info, index) => info && { ...info, form8865ScheduleK1CopyIndex: index },
  },
});
