/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8978Info } from "./resolveInfo.js";

export const form8978Spec = makeFormSpec({
  formId: "form-8978",
  shortId: "8978",
  displayName: "Form 8978",
  relativeDir: "federal/8978",
  register,
  resolveInfo: resolve8978Info,
  /* One form for each source, the AAR form first, four years to a form (federal/8978/plan.ts). */
  copies: {
    count: (info) => Math.max(1, info?.form8978?.copies.length ?? 1),
    select: (info, index) => info && { ...info, form8978CopyIndex: index },
  },
});
