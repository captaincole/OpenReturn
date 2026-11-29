/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3526Info } from "./resolveInfo.js";

/* FTB 3526 and 3805P feed the 540 (line 63 and Schedule CA line 9); Schedule P reads the 540 and feeds line 61. */
export const form3526Spec = makeFormSpec({
  formId: "form-3526",
  shortId: "3526",
  displayName: "FTB 3526",
  relativeDir: "state/ca/3526",
  register,
  resolveInfo: resolve3526Info,
});
