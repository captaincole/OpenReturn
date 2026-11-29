/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8844Info } from "./resolveInfo.js";

export const form8844Spec = makeFormSpec({
  formId: "form-8844",
  shortId: "8844",
  displayName: "Form 8844",
  relativeDir: "federal/8844",
  register,
  resolveInfo: resolve8844Info,
});
