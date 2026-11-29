/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3504Info } from "./resolveInfo.js";

export const form3504Spec = makeFormSpec({
  formId: "form-3504",
  shortId: "3504",
  displayName: "FTB 3504",
  relativeDir: "state/ca/3504",
  register,
  resolveInfo: resolve3504Info,
  /* One form per enrolled member: "Your first name", "SSN" (ca-3504-face-2025). */
  copies: {
    count: (info) => info?.form3504Copies?.length || 1,
    select: (info, index) => info && { ...info, form3504CopyIndex: index },
  },
});
