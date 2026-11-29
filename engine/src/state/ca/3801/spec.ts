/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3801Info } from "./resolveInfo.js";

export const form3801Spec = makeFormSpec({
  formId: "form-3801",
  shortId: "3801",
  displayName: "FTB 3801",
  relativeDir: "state/ca/3801",
  register,
  resolveInfo: resolve3801Info,
});
