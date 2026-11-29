/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8835Info } from "./resolveInfo.js";

export const form8835Spec = makeFormSpec({
  formId: "form-8835",
  shortId: "8835",
  displayName: "Form 8835",
  relativeDir: "federal/8835",
  register,
  resolveInfo: resolve8835Info,
  // One Form 8835 for each facility, and one for the pass-through credits (8835/copies.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8835Copies?.length ?? 1),
    select: (info, index) => info && { ...info, form8835CopyIndex: index },
  },
});
