/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8840Info } from "./resolveInfo.js";

export const form8840Spec = makeFormSpec({
  formId: "form-8840",
  shortId: "8840",
  displayName: "Form 8840",
  relativeDir: "federal/8840",
  register,
  resolveInfo: resolve8840Info,
  // "Each alien individual must file a separate Form 8840" (federal/8840/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8840Claims?.length ?? 1),
    select: (info, index) => info && { ...info, form8840CopyIndex: index },
  },
});
