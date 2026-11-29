/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8992Info } from "./resolveInfo.js";

export const form8992Spec = makeFormSpec({
  formId: "form-8992",
  shortId: "8992",
  displayName: "Form 8992",
  relativeDir: "federal/8992",
  register,
  resolveInfo: resolve8992Info,
});
