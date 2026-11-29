/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve2555Info } from "./resolveInfo.js";

export const form2555Spec = makeFormSpec({
  formId: "form-2555",
  shortId: "2555",
  displayName: "Form 2555",
  relativeDir: "federal/2555",
  register,
  resolveInfo: resolve2555Info,
  // One Form 2555 for each person who claims an exclusion (federal/2555/filingInfo.ts).
  copies: {
    count: (info) => info?.form2555Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form2555CopyIndex: index },
  },
});
