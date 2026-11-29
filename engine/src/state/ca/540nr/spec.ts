/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve540NRInfo } from "./resolveInfo.js";

/* Wired with no rules yet: every field is blank, and only a must-file decision turns the form on. */
export const form540NRSpec = makeFormSpec({
  formId: "form-540nr",
  shortId: "540nr",
  displayName: "Form 540NR",
  relativeDir: "state/ca/540nr",
  register,
  resolveInfo: resolve540NRInfo,
});
