/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3115Info } from "./resolveInfo.js";

export const form3115Spec = makeFormSpec({
  formId: "form-3115",
  shortId: "3115",
  displayName: "Form 3115",
  relativeDir: "federal/3115",
  register,
  resolveInfo: resolve3115Info,
  // "Ordinarily, you are required to file a separate Form 3115 for each accounting method change" (irs-3115-inst-2025::sec::method-change-procedures::b02).
  copies: {
    count: (info) => info?.form3115Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form3115CopyIndex: index },
  },
});
