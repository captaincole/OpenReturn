/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8997Info } from "./resolveInfo.js";

export const form8997Spec = makeFormSpec({
  formId: "form-8997",
  shortId: "8997",
  displayName: "Form 8997",
  relativeDir: "federal/8997",
  register,
  resolveInfo: resolve8997Info,
});
