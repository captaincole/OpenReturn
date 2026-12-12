/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form8865Attachments } from "./requiredAttachments.js";
import { resolve8865Info } from "./resolveInfo.js";

export const form8865Spec = makeFormSpec({
  formId: "form-8865",
  shortId: "8865",
  displayName: "Form 8865",
  relativeDir: "federal/8865",
  register,
  resolveInfo: resolve8865Info,
  attachments: form8865Attachments,
  // "Complete a separate Form 8865 and the applicable schedules for each foreign partnership" (irs-8865-inst-2025::sec::who-must-file::b01).
  copies: {
    count: (info) => Math.max(1, info?.form8865Copies?.length ?? 0),
    select: (info, index) => info && { ...info, form8865CopyIndex: index },
  },
});
