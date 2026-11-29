/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8936Info } from "./resolveInfo.js";

export const form8936Spec = makeFormSpec({
  formId: "form-8936",
  shortId: "8936",
  displayName: "Form 8936",
  relativeDir: "federal/8936",
  register,
  resolveInfo: resolve8936Info,
});
