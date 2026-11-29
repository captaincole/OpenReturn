/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4684Info } from "./resolveInfo.js";

export const form4684Spec = makeFormSpec({
  formId: "form-4684",
  shortId: "4684",
  displayName: "Form 4684",
  relativeDir: "federal/4684",
  register,
  resolveInfo: resolve4684Info,
  copies: {
    count: (info) => info?.casualtyEvents?.length ?? 1,
    select: (info, index) => info && { ...info, form4684CopyIndex: index },
  },
});
