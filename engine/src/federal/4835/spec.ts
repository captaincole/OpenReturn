/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4835Info } from "./resolveInfo.js";

export const form4835Spec = makeFormSpec({
  formId: "form-4835",
  shortId: "4835",
  displayName: "Form 4835",
  relativeDir: "federal/4835",
  register,
  resolveInfo: resolve4835Info,
  /* One Form 4835 for each farm rental (federal/4835/farmTotals.ts); pages 2 and 3 are the instructions. */
  copies: {
    count: (info) => info?.form4835Copies?.length ?? 1,
    select: (info, index) => info && { ...info, ...info.form4835Copies?.[index] },
    laterCopyPages: [0],
  },
});
