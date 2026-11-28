/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8959Info } from "./resolveInfo.js";

export const form8959Spec = makeFormSpec({
  formId: "form-8959",
  shortId: "8959",
  displayName: "Form 8959",
  relativeDir: "federal/8959",
  register,
  resolveInfo: resolve8959Info,
});
