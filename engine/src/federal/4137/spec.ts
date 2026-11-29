/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4137Info } from "./resolveInfo.js";

export const form4137Spec = makeFormSpec({
  formId: "form-4137",
  shortId: "4137",
  displayName: "Form 4137",
  relativeDir: "federal/4137",
  register,
  resolveInfo: resolve4137Info,
  copies: {
    count: (info) => info?.form4137Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form4137CopyIndex: index },
  },
});
