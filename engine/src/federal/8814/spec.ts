/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8814Info } from "./resolveInfo.js";

export const form8814Spec = makeFormSpec({
  formId: "form-8814",
  shortId: "8814",
  displayName: "Form 8814",
  relativeDir: "federal/8814",
  register,
  resolveInfo: resolve8814Info,
  copies: {
    count: (info) => info?.form8814Children?.length ?? 1,
    select: (info, index) => info && { ...info, form8814CopyIndex: index },
  },
});
