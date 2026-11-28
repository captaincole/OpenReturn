/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1040Info } from "./resolveInfo.js";

export const form1040Spec = makeFormSpec({
  formId: "form-1040",
  shortId: "1040",
  displayName: "Form 1040",
  relativeDir: "federal/1040",
  register,
  resolveInfo: resolve1040Info,
});
