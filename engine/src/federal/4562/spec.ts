/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4562Info } from "./resolveInfo.js";

/* Form 4562 (one per activity) and Form 8829 (one per home office) feed Schedules C and E. */
export const form4562Spec = makeFormSpec({
  formId: "form-4562",
  shortId: "4562",
  displayName: "Form 4562",
  relativeDir: "federal/4562",
  register,
  resolveInfo: resolve4562Info,
  copies: {
    count: (info) => info?.form4562Activities?.length ?? 1,
    select: (info, index) => info && { ...info, form4562CopyIndex: index },
  },
});
