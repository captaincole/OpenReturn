/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { scheduleOAttachments } from "./requiredAttachments.js";
import { resolve8865ScheduleOInfo } from "./resolveInfo.js";

export const form8865ScheduleOSpec = makeFormSpec({
  formId: "form-8865-schedule-o",
  shortId: "8865-schedule-o",
  displayName: "Schedule O (Form 8865)",
  relativeDir: "federal/8865-schedule-o",
  register,
  resolveInfo: resolve8865ScheduleOInfo,
  attachments: scheduleOAttachments,
  // One Schedule O with the Form 8865 of each partnership whose filer is a Category 3 filer (resolveInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8865ScheduleOCopies?.length ?? 0),
    select: (info, index) => info && { ...info, form8865ScheduleOCopyIndex: index },
  },
});
