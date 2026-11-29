/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8908Info } from "./resolveInfo.js";

export const form8908Spec = makeFormSpec({
  formId: "form-8908",
  shortId: "8908",
  displayName: "Form 8908",
  relativeDir: "federal/8908",
  register,
  resolveInfo: resolve8908Info,
});
