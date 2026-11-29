/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3540Info } from "./resolveInfo.js";

export const form3540Spec = makeFormSpec({
  formId: "form-3540",
  shortId: "3540",
  displayName: "FTB 3540",
  relativeDir: "state/ca/3540",
  register,
  resolveInfo: resolve3540Info,
});
