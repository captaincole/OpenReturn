/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8697Info } from "./resolveInfo.js";

export const form8697Spec = makeFormSpec({
  formId: "form-8697",
  shortId: "8697",
  displayName: "Form 8697",
  relativeDir: "federal/8697",
  register,
  resolveInfo: resolve8697Info,
  // More than 2 (Part I) or 3 (Part II) prior years: "attach additional Forms 8697" (8697/plan.ts).
  copies: {
    count: (info) => info?.form8697?.copyCount ?? 1,
    select: (info, index) => info && { ...info, form8697CopyIndex: index },
  },
});
