/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6198Info } from "./resolveInfo.js";

export const form6198Spec = makeFormSpec({
  formId: "form-6198",
  shortId: "6198",
  displayName: "Form 6198",
  relativeDir: "federal/6198",
  register,
  resolveInfo: resolve6198Info,
  /* One copy for each activity that files it (irs-6198-inst-2025::sec::aggregation-or-separation::b01). */
  copies: {
    count: (info) => info?.form6198Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form6198CopyIndex: index },
  },
});
