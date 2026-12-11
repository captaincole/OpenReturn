/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { copyCount, selectCopy } from "./cfcCopy.js";
import { form8990Attachments } from "./requiredAttachments.js";
import { resolve8990Info } from "./resolveInfo.js";

export const form8990Spec = makeFormSpec({
  formId: "form-8990",
  shortId: "8990",
  displayName: "Form 8990",
  relativeDir: "federal/8990",
  register,
  resolveInfo: resolve8990Info,
  attachments: form8990Attachments,
  // The taxpayer's own form, then one copy for each applicable CFC (cfcCopy.ts, 8990-F4).
  copies: { count: copyCount, select: selectCopy },
});
