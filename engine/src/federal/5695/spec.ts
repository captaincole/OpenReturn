/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5695Info } from "./resolveInfo.js";

export const form5695Spec = makeFormSpec({
  formId: "form-5695",
  shortId: "5695",
  displayName: "Form 5695",
  relativeDir: "federal/5695",
  register,
  resolveInfo: resolve5695Info,
});
