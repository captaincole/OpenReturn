/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8611Info } from "./resolveInfo.js";

export const form8611Spec = makeFormSpec({
  formId: "form-8611",
  shortId: "8611",
  displayName: "Form 8611",
  relativeDir: "federal/8611",
  register,
  resolveInfo: resolve8611Info,
  // One Form 8611 for each building (federal/8611/resolveInfo.ts); page 3 is instructions.
  copies: {
    count: (info) => Math.max(1, info?.form8611Copies?.length ?? 1),
    select: (info, index) => info && { ...info, form8611CopyIndex: index },
    laterCopyPages: [0, 1],
  },
});
