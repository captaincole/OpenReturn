/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve172Info } from "./resolveInfo.js";

export const form172Spec = makeFormSpec({
  formId: "form-172",
  shortId: "172",
  displayName: "Form 172",
  relativeDir: "federal/172",
  register,
  resolveInfo: resolve172Info,
});
