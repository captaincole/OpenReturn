/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933Info } from "./resolveInfo.js";

export const form8933Spec = makeFormSpec({
  formId: "form-8933",
  shortId: "8933",
  displayName: "Form 8933",
  relativeDir: "federal/8933",
  register,
  resolveInfo: resolve8933Info,
  // One Form 8933 for each facility, one for the elected credits and one for the K-1 credits (8933/copies.ts).
  copies: {
    count: (info) => info?.form8933Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933CopyIndex: index },
  },
});
