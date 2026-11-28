/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3548Info } from "./resolveInfo.js";

export const form3548Spec = makeFormSpec({
  formId: "form-3548",
  shortId: "3548",
  displayName: "FTB 3548",
  relativeDir: "state/ca/3548",
  register,
  resolveInfo: resolve3548Info,
});
