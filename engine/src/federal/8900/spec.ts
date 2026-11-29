/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8900Info } from "./resolveInfo.js";

export const form8900Spec = makeFormSpec({
  formId: "form-8900",
  shortId: "8900",
  displayName: "Form 8900",
  relativeDir: "federal/8900",
  register,
  resolveInfo: resolve8900Info,
});
