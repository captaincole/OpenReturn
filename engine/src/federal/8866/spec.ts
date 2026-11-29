/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8866Info } from "./resolveInfo.js";

export const form8866Spec = makeFormSpec({
  formId: "form-8866",
  shortId: "8866",
  displayName: "Form 8866",
  relativeDir: "federal/8866",
  register,
  resolveInfo: resolve8866Info,
  // More than 2 prior years: "attach additional Forms 8866 as needed" (8866/plan.ts).
  copies: {
    count: (info) => info?.form8866?.copyCount ?? 1,
    select: (info, index) => info && { ...info, form8866CopyIndex: index },
  },
});
