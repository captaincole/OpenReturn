/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { resolve8949Info } from "../../filingInfoResolvers.js";
import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";

export const form8949Spec = makeFormSpec({
  formId: "form-8949",
  shortId: "8949",
  displayName: "Form 8949",
  relativeDir: "federal/8949",
  register,
  resolveInfo: resolve8949Info,
  copies: {
    count: (info) => info?.form8949Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form8949CopyIndex: index },
  },
});
