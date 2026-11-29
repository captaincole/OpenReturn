/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3807Info } from "./resolveInfo.js";

export const form3807Spec = makeFormSpec({
  formId: "form-3807",
  shortId: "3807",
  displayName: "FTB 3807",
  relativeDir: "state/ca/3807",
  register,
  resolveInfo: resolve3807Info,
});
