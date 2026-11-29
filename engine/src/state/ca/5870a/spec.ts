/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5870AInfo } from "./resolveInfo.js";

export const form5870ASpec = makeFormSpec({
  formId: "form-5870a",
  shortId: "5870a",
  displayName: "FTB 5870A",
  relativeDir: "state/ca/5870a",
  register,
  resolveInfo: resolve5870AInfo,
});
