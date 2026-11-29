/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8886Info } from "./resolveInfo.js";

export const form8886Spec = makeFormSpec({
  formId: "form-8886",
  shortId: "8886",
  displayName: "Form 8886",
  relativeDir: "federal/8886",
  register,
  resolveInfo: resolve8886Info,
  // One Form 8886 for each reportable transaction (federal/8886/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8886Transactions?.length ?? 1),
    select: (info, index) => info && { ...info, form8886CopyIndex: index },
  },
});
