/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8275Info } from "./resolveInfo.js";

export const form8275Spec = makeFormSpec({
  formId: "form-8275",
  shortId: "8275",
  displayName: "Form 8275",
  relativeDir: "federal/8275",
  register,
  resolveInfo: resolve8275Info,
  // One Form 8275 for each disclosure statement (federal/8275/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8275Statements?.length ?? 1),
    select: (info, index) => info && { ...info, form8275CopyIndex: index },
  },
});
