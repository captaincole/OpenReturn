/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3531Info } from "./resolveInfo.js";

export const form3531Spec = makeFormSpec({
  formId: "form-3531",
  shortId: "3531",
  displayName: "FTB 3531",
  relativeDir: "state/ca/3531",
  register,
  resolveInfo: resolve3531Info,
});
