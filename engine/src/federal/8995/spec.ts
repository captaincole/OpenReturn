/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8995Info } from "./resolveInfo.js";

export const form8995Spec = makeFormSpec({
  formId: "form-8995",
  shortId: "8995",
  displayName: "Form 8995",
  relativeDir: "federal/8995",
  register,
  resolveInfo: resolve8995Info,
});
