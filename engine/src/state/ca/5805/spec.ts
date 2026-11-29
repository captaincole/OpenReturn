/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5805Info } from "./resolveInfo.js";

export const form5805Spec = makeFormSpec({
  formId: "form-5805",
  shortId: "5805",
  displayName: "FTB 5805",
  relativeDir: "state/ca/5805",
  register,
  resolveInfo: resolve5805Info,
});
