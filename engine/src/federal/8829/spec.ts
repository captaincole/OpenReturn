/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8829Info } from "./resolveInfo.js";

export const form8829Spec = makeFormSpec({
  formId: "form-8829",
  shortId: "8829",
  displayName: "Form 8829",
  relativeDir: "federal/8829",
  register,
  resolveInfo: resolve8829Info,
  copies: {
    count: (info) => info?.form8829Businesses?.length ?? 1,
    select: (info, index) => info && { ...info, form8829CopyIndex: index },
  },
});
