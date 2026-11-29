/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3831Info } from "./resolveInfo.js";

export const form3831Spec = makeFormSpec({
  formId: "form-3831",
  shortId: "3831",
  displayName: "FTB 3831",
  relativeDir: "state/ca/3831",
  register,
  resolveInfo: resolve3831Info,
});
