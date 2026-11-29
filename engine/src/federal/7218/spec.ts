/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7218Info } from "./resolveInfo.js";

export const form7218Spec = makeFormSpec({
  formId: "form-7218",
  shortId: "7218",
  displayName: "Form 7218",
  relativeDir: "federal/7218",
  register,
  resolveInfo: resolve7218Info,
  // One Form 7218 for each facility, and one for the pass-through credits (7218/copies.ts).
  copies: {
    count: (info) => info?.form7218Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form7218CopyIndex: index },
  },
});
