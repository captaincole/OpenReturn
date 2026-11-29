/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form7205CopyCount } from "./figures.js";
import { resolve7205Info } from "./resolveInfo.js";

export const form7205Spec = makeFormSpec({
  formId: "form-7205",
  shortId: "7205",
  displayName: "Form 7205",
  relativeDir: "federal/7205",
  register,
  resolveInfo: resolve7205Info,
  /* Four building rows to a form (federal/7205/figures.ts form7205CopyCount). */
  copies: {
    count: (info) => form7205CopyCount(info?.form7205?.rows.length ?? 0),
    select: (info, index) => info && { ...info, form7205CopyIndex: index },
  },
});
