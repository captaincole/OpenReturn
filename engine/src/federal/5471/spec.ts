/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471Info } from "./resolveInfo.js";

export const form5471Spec = makeFormSpec({
  formId: "form-5471",
  shortId: "5471",
  displayName: "Form 5471",
  relativeDir: "federal/5471",
  register,
  resolveInfo: resolve5471Info,
});
