/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8858Info } from "./resolveInfo.js";

export const form8858Spec = makeFormSpec({
  formId: "form-8858",
  shortId: "8858",
  displayName: "Form 8858",
  relativeDir: "federal/8858",
  register,
  resolveInfo: resolve8858Info,
});
