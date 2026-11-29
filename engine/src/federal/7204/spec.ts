/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7204Info } from "./resolveInfo.js";

export const form7204Spec = makeFormSpec({
  formId: "form-7204",
  shortId: "7204",
  displayName: "Form 7204",
  relativeDir: "federal/7204",
  register,
  resolveInfo: resolve7204Info,
  // One Form 7204 for each contested foreign tax (federal/7204/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form7204Contests?.length ?? 1),
    select: (info, index) => info && { ...info, form7204CopyIndex: index },
  },
});
