/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8594Info } from "./resolveInfo.js";

export const form8594Spec = makeFormSpec({
  formId: "form-8594",
  shortId: "8594",
  displayName: "Form 8594",
  relativeDir: "federal/8594",
  register,
  resolveInfo: resolve8594Info,
  // One Form 8594 per sale (federal/8594/figures.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8594Statements?.length ?? 1),
    select: (info, index) => info && { ...info, form8594CopyIndex: index },
  },
});
