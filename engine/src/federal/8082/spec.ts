/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8082Info } from "./resolveInfo.js";

export const form8082Spec = makeFormSpec({
  formId: "form-8082",
  shortId: "8082",
  displayName: "Form 8082",
  relativeDir: "federal/8082",
  register,
  resolveInfo: resolve8082Info,
});
