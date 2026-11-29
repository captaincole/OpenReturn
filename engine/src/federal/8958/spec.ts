/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8958Info } from "./resolveInfo.js";

export const form8958Spec = makeFormSpec({
  formId: "form-8958",
  shortId: "8958",
  displayName: "Form 8958",
  relativeDir: "federal/8958",
  register,
  resolveInfo: resolve8958Info,
});
