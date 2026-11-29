/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3821Info } from "./resolveInfo.js";

export const form3821Spec = makeFormSpec({
  formId: "form-3821",
  shortId: "3821",
  displayName: "FTB 3821",
  relativeDir: "state/ca/3821",
  register,
  resolveInfo: resolve3821Info,
});
