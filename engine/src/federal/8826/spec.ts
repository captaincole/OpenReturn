/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8826Info } from "./resolveInfo.js";

export const form8826Spec = makeFormSpec({
  formId: "form-8826",
  shortId: "8826",
  displayName: "Form 8826",
  relativeDir: "federal/8826",
  register,
  resolveInfo: resolve8826Info,
});
