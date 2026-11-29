/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3820Info } from "./resolveInfo.js";

export const form3820Spec = makeFormSpec({
  formId: "form-3820",
  shortId: "3820",
  displayName: "FTB 3820",
  relativeDir: "state/ca/3820",
  register,
  resolveInfo: resolve3820Info,
});
