/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8925Info } from "./resolveInfo.js";

export const form8925Spec = makeFormSpec({
  formId: "form-8925",
  shortId: "8925",
  displayName: "Form 8925",
  relativeDir: "federal/8925",
  register,
  resolveInfo: resolve8925Info,
});
