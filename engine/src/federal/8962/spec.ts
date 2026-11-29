/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8962Info } from "./resolveInfo.js";

export const form8962Spec = makeFormSpec({
  formId: "form-8962",
  shortId: "8962",
  displayName: "Form 8962",
  relativeDir: "federal/8962",
  register,
  resolveInfo: resolve8962Info,
});
