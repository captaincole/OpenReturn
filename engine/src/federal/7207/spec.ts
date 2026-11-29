/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7207Info } from "./resolveInfo.js";

export const form7207Spec = makeFormSpec({
  formId: "form-7207",
  shortId: "7207",
  displayName: "Form 7207",
  relativeDir: "federal/7207",
  register,
  resolveInfo: resolve7207Info,
  // One Form 7207 for each facility, and one for the pass-through credits (7207/copies.ts).
  copies: {
    count: (info) => info?.form7207Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form7207CopyIndex: index },
  },
});
