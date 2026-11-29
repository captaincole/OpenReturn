/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8825Info } from "./resolveInfo.js";

export const form8825Spec = makeFormSpec({
  formId: "form-8825",
  shortId: "8825",
  displayName: "Form 8825",
  relativeDir: "federal/8825",
  register,
  resolveInfo: resolve8825Info,
});
