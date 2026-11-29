/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8932Info } from "./resolveInfo.js";

export const form8932Spec = makeFormSpec({
  formId: "form-8932",
  shortId: "8932",
  displayName: "Form 8932",
  relativeDir: "federal/8932",
  register,
  resolveInfo: resolve8932Info,
});
