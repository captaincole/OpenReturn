/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form8912CopyCount } from "./copies.js";
import { resolve8912Info } from "./resolveInfo.js";

export const form8912Spec = makeFormSpec({
  formId: "form-8912",
  shortId: "8912",
  displayName: "Form 8912",
  relativeDir: "federal/8912",
  register,
  resolveInfo: resolve8912Info,
  // "Complete and attach as many copies of Part III ... Part IV" (federal/8912/copies.ts).
  copies: {
    count: (info) => form8912CopyCount(info?.form8912),
    select: (info, index) => info && { ...info, form8912CopyIndex: index },
    laterCopyPages: [1, 2],
  },
});
