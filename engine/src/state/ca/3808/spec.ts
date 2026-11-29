/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3808Info } from "./resolveInfo.js";

export const form3808Spec = makeFormSpec({
  formId: "form-3808",
  shortId: "3808",
  displayName: "FTB 3808",
  relativeDir: "state/ca/3808",
  register,
  resolveInfo: resolve3808Info,
});
