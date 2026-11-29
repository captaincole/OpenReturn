/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3514Info } from "./resolveInfo.js";

/* FTB 3514 feeds the 540's lines 75-77. */
export const form3514Spec = makeFormSpec({
  formId: "form-3514",
  shortId: "3514",
  displayName: "FTB 3514",
  relativeDir: "state/ca/3514",
  register,
  resolveInfo: resolve3514Info,
});
