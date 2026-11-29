/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7210Info } from "./resolveInfo.js";

export const form7210Spec = makeFormSpec({
  formId: "form-7210",
  shortId: "7210",
  displayName: "Form 7210",
  relativeDir: "federal/7210",
  register,
  resolveInfo: resolve7210Info,
  // One Form 7210 for each clean hydrogen facility (7210/resolveInfo.ts).
  copies: {
    count: (info) => info?.form7210Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form7210CopyIndex: index },
  },
});
