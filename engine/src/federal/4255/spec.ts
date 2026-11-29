/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form4255CopyCount } from "./copies.js";
import { resolve4255Info } from "./resolveInfo.js";

export const form4255Spec = makeFormSpec({
  formId: "form-4255",
  shortId: "4255",
  displayName: "Form 4255",
  relativeDir: "federal/4255",
  register,
  resolveInfo: resolve4255Info,
  // More than four Part II properties: "attach additional Forms 4255" (4255/copies.ts).
  copies: {
    count: (info) => form4255CopyCount(info?.form4255),
    select: (info, index) => info && { ...info, form4255CopyIndex: index },
  },
});
