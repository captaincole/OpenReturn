/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8838Info } from "./resolveInfo.js";

export const form8838Spec = makeFormSpec({
  formId: "form-8838",
  shortId: "8838",
  displayName: "Form 8838",
  relativeDir: "federal/8838",
  register,
  resolveInfo: resolve8838Info,
});
