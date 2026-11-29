/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3523Info } from "./resolveInfo.js";

export const form3523Spec = makeFormSpec({
  formId: "form-3523",
  shortId: "3523",
  displayName: "FTB 3523",
  relativeDir: "state/ca/3523",
  register,
  resolveInfo: resolve3523Info,
});
