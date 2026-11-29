/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3592Info } from "./resolveInfo.js";

export const form3592Spec = makeFormSpec({
  formId: "form-3592",
  shortId: "3592",
  displayName: "FTB 3592",
  relativeDir: "state/ca/3592",
  register,
  resolveInfo: resolve3592Info,
});
