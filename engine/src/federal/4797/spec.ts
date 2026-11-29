/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form4797CopyCount } from "./copies.js";
import { resolve4797Info } from "./resolveInfo.js";

export const form4797Spec = makeFormSpec({
  formId: "form-4797",
  shortId: "4797",
  displayName: "Form 4797",
  relativeDir: "federal/4797",
  register,
  resolveInfo: resolve4797Info,
  // More than four properties in a part: "use additional forms" (4797/copies.ts).
  copies: {
    count: (info) => form4797CopyCount(info?.form4797),
    select: (info, index) => info && { ...info, form4797CopyIndex: index },
  },
});
