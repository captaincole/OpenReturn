/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5074Info } from "./resolveInfo.js";

export const form5074Spec = makeFormSpec({
  formId: "form-5074",
  shortId: "5074",
  displayName: "Form 5074",
  relativeDir: "federal/5074",
  register,
  resolveInfo: resolve5074Info,
});
