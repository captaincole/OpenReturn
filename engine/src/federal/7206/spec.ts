/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7206Info } from "./resolveInfo.js";

export const form7206Spec = makeFormSpec({
  formId: "form-7206",
  shortId: "7206",
  displayName: "Form 7206",
  relativeDir: "federal/7206",
  register,
  resolveInfo: resolve7206Info,
  // One Form 7206 for each plan (the form's note).
  copies: {
    count: (info) => info?.form7206Plans?.length ?? 1,
    select: (info, index) => info && { ...info, form7206CopyIndex: index },
  },
});
