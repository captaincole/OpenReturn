/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form8820CopyCount } from "./copies.js";
import { resolve8820Info } from "./resolveInfo.js";

export const form8820Spec = makeFormSpec({
  formId: "form-8820",
  shortId: "8820",
  displayName: "Form 8820",
  relativeDir: "federal/8820",
  register,
  resolveInfo: resolve8820Info,
  /* "Attach as many Part II pages as needed": one page 2 per 26 drugs; page 1 prints once (8820/copies.ts). */
  copies: {
    count: (info) => form8820CopyCount(info),
    select: (info, index) => info && { ...info, form8820CopyIndex: index },
    laterCopyPages: [1],
  },
});
