/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7211Info } from "./resolveInfo.js";

export const form7211Spec = makeFormSpec({
  formId: "form-7211",
  shortId: "7211",
  displayName: "Form 7211",
  relativeDir: "federal/7211",
  register,
  resolveInfo: resolve7211Info,
  // One form for each facility, and one for the pass-through credits (7211/copies.ts).
  copies: {
    count: (info) => info?.form7211Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form7211CopyIndex: index },
  },
});
