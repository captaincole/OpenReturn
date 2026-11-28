/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3814Info } from "./resolveInfo.js";

export const form3814Spec = makeFormSpec({
  formId: "form-3814",
  shortId: "3814",
  displayName: "FTB 3814",
  relativeDir: "state/ca/3814",
  register,
  resolveInfo: resolve3814Info,
});
