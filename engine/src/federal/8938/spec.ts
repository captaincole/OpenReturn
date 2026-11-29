/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8938Info } from "./resolveInfo.js";

export const form8938Spec = makeFormSpec({
  formId: "form-8938",
  shortId: "8938",
  displayName: "Form 8938",
  relativeDir: "federal/8938",
  register,
  resolveInfo: resolve8938Info,
  /* One page 2 per foreign account, asset or issuer; page 1 prints once (resolveInfo.ts). */
  copies: {
    count: (info) => info?.form8938?.copies ?? 1,
    select: (info, index) => info && { ...info, form8938CopyIndex: index },
    laterCopyPages: [1],
  },
});
