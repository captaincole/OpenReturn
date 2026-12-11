/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form926Attachments } from "./requiredAttachments.js";
import { resolve926Info } from "./resolveInfo.js";

export const form926Spec = makeFormSpec({
  formId: "form-926",
  shortId: "926",
  displayName: "Form 926",
  relativeDir: "federal/926",
  register,
  resolveInfo: resolve926Info,
  attachments: form926Attachments,
  // One Form 926 for each transferee foreign corporation (federal/926/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form926Copies?.length ?? 1),
    select: (info, index) => info && { ...info, form926CopyIndex: index },
  },
});
