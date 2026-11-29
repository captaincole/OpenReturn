/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8919Info } from "./resolveInfo.js";

export const form8919Spec = makeFormSpec({
  formId: "form-8919",
  shortId: "8919",
  displayName: "Form 8919",
  relativeDir: "federal/8919",
  register,
  resolveInfo: resolve8919Info,
  copies: {
    count: (info) => info?.form8919Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form8919CopyIndex: index },
  },
});
