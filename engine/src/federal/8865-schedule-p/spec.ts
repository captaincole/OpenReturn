/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865SchedulePInfo } from "./resolveInfo.js";

export const form8865SchedulePSpec = makeFormSpec({
  formId: "form-8865-schedule-p",
  shortId: "8865-schedule-p",
  displayName: "Schedule P (Form 8865)",
  relativeDir: "federal/8865-schedule-p",
  register,
  resolveInfo: resolve8865SchedulePInfo,
  // "Complete a separate Form 8865 and the applicable schedules for each foreign partnership" (irs-8865-inst-2025::sec::who-must-file::b01).
  copies: {
    count: (info) => Math.max(1, info?.form8865SchedulePCopies?.length ?? 0),
    select: (info, index) => info && { ...info, form8865SchedulePCopyIndex: index },
  },
});
