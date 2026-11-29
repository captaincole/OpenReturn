/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8888Info } from "./resolveInfo.js";

export const form8888Spec = makeFormSpec({
  formId: "form-8888",
  shortId: "8888",
  displayName: "Form 8888",
  relativeDir: "federal/8888",
  register,
  resolveInfo: resolve8888Info,
});
