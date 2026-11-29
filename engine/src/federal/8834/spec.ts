/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8834Info } from "./resolveInfo.js";

export const form8834Spec = makeFormSpec({
  formId: "form-8834",
  shortId: "8834",
  displayName: "Form 8834",
  relativeDir: "federal/8834",
  register,
  resolveInfo: resolve8834Info,
});
