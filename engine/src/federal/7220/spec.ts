/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form7220Attachments } from "./requiredAttachments.js";
import { resolve7220Info } from "./resolveInfo.js";

export const form7220Spec = makeFormSpec({
  formId: "form-7220",
  shortId: "7220",
  displayName: "Form 7220",
  relativeDir: "federal/7220",
  register,
  resolveInfo: resolve7220Info,
  // One form for each facility, then its attached copies for rows beyond the tables (copies.ts).
  copies: {
    count: (info) => Math.max(1, info?.form7220Copies?.length ?? 1),
    select: (info, index) => info && { ...info, form7220CopyIndex: index },
  },
  attachments: form7220Attachments,
});
