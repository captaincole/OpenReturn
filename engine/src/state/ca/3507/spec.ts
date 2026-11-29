/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3507Info } from "./resolveInfo.js";

export const form3507Spec = makeFormSpec({
  formId: "form-3507",
  shortId: "3507",
  displayName: "FTB 3507",
  relativeDir: "state/ca/3507",
  register,
  resolveInfo: resolve3507Info,
});
