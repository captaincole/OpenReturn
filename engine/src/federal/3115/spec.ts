/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3115Info } from "./resolveInfo.js";

export const form3115Spec = makeFormSpec({
  formId: "form-3115",
  shortId: "3115",
  displayName: "Form 3115",
  relativeDir: "federal/3115",
  register,
  resolveInfo: resolve3115Info,
});
