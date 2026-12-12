/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form8283Attachments } from "./requiredAttachments.js";
import { resolve8283Info } from "./resolveInfo.js";

export const form8283Spec = makeFormSpec({
  formId: "form-8283",
  shortId: "8283",
  displayName: "Form 8283",
  relativeDir: "federal/8283",
  register,
  resolveInfo: resolve8283Info,
  attachments: form8283Attachments,
  /* Four Section A rows to a form (federal/8283/lines.ts form8283Plan). */
  copies: {
    count: (info) => info?.form8283Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form8283CopyIndex: index },
  },
});
