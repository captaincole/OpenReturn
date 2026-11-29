/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8896Info } from "./resolveInfo.js";

export const form8896Spec = makeFormSpec({
  formId: "form-8896",
  shortId: "8896",
  displayName: "Form 8896",
  relativeDir: "federal/8896",
  register,
  resolveInfo: resolve8896Info,
});
