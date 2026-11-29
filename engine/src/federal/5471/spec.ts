/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471Info } from "./resolveInfo.js";

export const form5471Spec = makeFormSpec({
  formId: "form-5471",
  shortId: "5471",
  displayName: "Form 5471",
  relativeDir: "federal/5471",
  register,
  resolveInfo: resolve5471Info,
  // One Form 5471 for each foreign corporation (federal/5471/corporations.ts), all six pages each.
  copies: {
    count: (info) => info?.form5471?.copies.length ?? 1,
    select: (info, index) => info && { ...info, form5471CopyIndex: index },
  },
});
