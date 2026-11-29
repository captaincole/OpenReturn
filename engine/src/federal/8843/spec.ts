/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8843Info } from "./resolveInfo.js";

export const form8843Spec = makeFormSpec({
  formId: "form-8843",
  shortId: "8843",
  displayName: "Form 8843",
  relativeDir: "federal/8843",
  register,
  resolveInfo: resolve8843Info,
  // One Form 8843 for each person who files one (federal/8843/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8843People?.length ?? 1),
    select: (info, index) => info && { ...info, form8843CopyIndex: index },
  },
});
