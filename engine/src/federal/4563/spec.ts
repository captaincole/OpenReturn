/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4563Info } from "./resolveInfo.js";

export const form4563Spec = makeFormSpec({
  formId: "form-4563",
  shortId: "4563",
  displayName: "Form 4563",
  relativeDir: "federal/4563",
  register,
  resolveInfo: resolve4563Info,
  // One Form 4563 for each person who excludes income (federal/4563/filingInfo.ts).
  copies: {
    count: (info) => info?.form4563Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form4563CopyIndex: index },
  },
});
