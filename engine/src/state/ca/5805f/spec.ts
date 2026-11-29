/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5805FInfo } from "./resolveInfo.js";

export const form5805FSpec = makeFormSpec({
  formId: "form-5805f",
  shortId: "5805f",
  displayName: "FTB 5805F",
  relativeDir: "state/ca/5805f",
  register,
  resolveInfo: resolve5805FInfo,
});
