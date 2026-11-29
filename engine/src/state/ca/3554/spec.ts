/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3554Info } from "./resolveInfo.js";

export const form3554Spec = makeFormSpec({
  formId: "form-3554",
  shortId: "3554",
  displayName: "FTB 3554",
  relativeDir: "state/ca/3554",
  register,
  resolveInfo: resolve3554Info,
});
