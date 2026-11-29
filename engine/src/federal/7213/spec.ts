/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7213Info } from "./resolveInfo.js";

export const form7213Spec = makeFormSpec({
  formId: "form-7213",
  shortId: "7213",
  displayName: "Form 7213",
  relativeDir: "federal/7213",
  register,
  resolveInfo: resolve7213Info,
  // One Form 7213 for each facility, and one for the K-1 credits (7213/copies.ts).
  copies: {
    count: (info) => info?.form7213Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form7213CopyIndex: index },
  },
});
