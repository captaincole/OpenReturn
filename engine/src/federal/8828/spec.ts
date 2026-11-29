/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8828Info } from "./resolveInfo.js";

export const form8828Spec = makeFormSpec({
  formId: "form-8828",
  shortId: "8828",
  displayName: "Form 8828",
  relativeDir: "federal/8828",
  register,
  resolveInfo: resolve8828Info,
  // One Form 8828 for each sold home that files (federal/8828/resolveInfo.ts).
  copies: {
    count: (info) => info?.form8828Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form8828CopyIndex: index },
  },
});
