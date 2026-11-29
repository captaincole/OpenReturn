/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8858Info } from "./resolveInfo.js";

export const form8858Spec = makeFormSpec({
  formId: "form-8858",
  shortId: "8858",
  displayName: "Form 8858",
  relativeDir: "federal/8858",
  register,
  resolveInfo: resolve8858Info,
  // One Form 8858 for each FDE or FB, and one for each event of the year (federal/8858/copies.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8858Copies?.length ?? 1),
    select: (info, index) => info && { ...info, form8858CopyIndex: index },
  },
});
