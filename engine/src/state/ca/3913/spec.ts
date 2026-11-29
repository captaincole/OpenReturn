/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3913Info } from "./resolveInfo.js";

export const form3913Spec = makeFormSpec({
  formId: "form-3913",
  shortId: "3913",
  displayName: "FTB 3913",
  relativeDir: "state/ca/3913",
  register,
  resolveInfo: resolve3913Info,
});
