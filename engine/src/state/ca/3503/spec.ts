/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3503Info } from "./resolveInfo.js";

export const form3503Spec = makeFormSpec({
  formId: "form-3503",
  shortId: "3503",
  displayName: "FTB 3503",
  relativeDir: "state/ca/3503",
  register,
  resolveInfo: resolve3503Info,
});
