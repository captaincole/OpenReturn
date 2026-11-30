/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865ScheduleHInfo } from "./resolveInfo.js";

export const form8865ScheduleHSpec = makeFormSpec({
  formId: "form-8865-schedule-h",
  shortId: "8865-schedule-h",
  displayName: "Schedule H (Form 8865)",
  relativeDir: "federal/8865-schedule-h",
  register,
  resolveInfo: resolve8865ScheduleHInfo,
  // "Complete a separate Schedule H for each partnership" (irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01).
  copies: {
    count: (info) => Math.max(1, info?.form8865ScheduleHCopies?.length ?? 0),
    select: (info, index) => info && { ...info, form8865ScheduleHCopyIndex: index },
  },
});
