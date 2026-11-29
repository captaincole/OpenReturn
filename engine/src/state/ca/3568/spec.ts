/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3568Info } from "./resolveInfo.js";

export const form3568Spec = makeFormSpec({
  formId: "form-3568",
  shortId: "3568",
  displayName: "FTB 3568",
  relativeDir: "state/ca/3568",
  register,
  resolveInfo: resolve3568Info,
  /* "For each dependent being claimed that does not have an SSN and an ITIN, a form FTB 3568". */
  copies: {
    count: (info) => info?.form3568Dependents?.length ?? 1,
    select: (info, index) => info && { ...info, form3568CopyIndex: index },
  },
});
