/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8379Info } from "./resolveInfo.js";

export const form8379Spec = makeFormSpec({
  formId: "form-8379",
  shortId: "8379",
  displayName: "Form 8379",
  relativeDir: "federal/8379",
  register,
  resolveInfo: resolve8379Info,
});
