/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve9000Info } from "./resolveInfo.js";

export const form9000Spec = makeFormSpec({
  formId: "form-9000",
  shortId: "9000",
  displayName: "Form 9000",
  relativeDir: "federal/9000",
  register,
  resolveInfo: resolve9000Info,
  /* One form for each spouse who elects (irs-9000-form-2025::sec::department-of-the-treasury::b01). */
  copies: {
    count: (info) => info?.form9000Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form9000CopyIndex: index },
    // Page 1 is the form; pages 2 to 4 are a blank page and the instructions.
    laterCopyPages: [0],
  },
});
