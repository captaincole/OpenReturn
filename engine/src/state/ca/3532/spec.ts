/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3532Info } from "./resolveInfo.js";

export const form3532Spec = makeFormSpec({
  formId: "form-3532",
  shortId: "3532",
  displayName: "FTB 3532",
  relativeDir: "state/ca/3532",
  register,
  resolveInfo: resolve3532Info,
});
