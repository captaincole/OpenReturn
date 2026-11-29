/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8882Info } from "./resolveInfo.js";

export const form8882Spec = makeFormSpec({
  formId: "form-8882",
  shortId: "8882",
  displayName: "Form 8882",
  relativeDir: "federal/8882",
  register,
  resolveInfo: resolve8882Info,
});
