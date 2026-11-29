/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8396Info } from "./resolveInfo.js";

export const form8396Spec = makeFormSpec({
  formId: "form-8396",
  shortId: "8396",
  displayName: "Form 8396",
  relativeDir: "federal/8396",
  register,
  resolveInfo: resolve8396Info,
});
