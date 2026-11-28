/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8862Info } from "./resolveInfo.js";

export const form8862Spec = makeFormSpec({
  formId: "form-8862",
  shortId: "8862",
  displayName: "Form 8862",
  relativeDir: "federal/8862",
  register,
  resolveInfo: resolve8862Info,
});
