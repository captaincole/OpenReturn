/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3468Info } from "./resolveInfo.js";

export const form3468Spec = makeFormSpec({
  formId: "form-3468",
  shortId: "3468",
  displayName: "Form 3468",
  relativeDir: "federal/3468",
  register,
  resolveInfo: resolve3468Info,
  // One Form 3468 for each property, and one for the cooperatives (3468/copies.ts).
  copies: {
    count: (info) => info?.form3468Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form3468CopyIndex: index },
  },
});
