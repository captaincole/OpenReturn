/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve540NRInfo } from "./resolveInfo.js";

/*
 * Every field has a rule (bindings.ts); a case the engine cannot figure is a
 * gap inside its binding. The resolver decides who files (mustFile.ts).
 */
export const form540NRSpec = makeFormSpec({
  formId: "form-540nr",
  shortId: "540nr",
  displayName: "Form 540NR",
  relativeDir: "state/ca/540nr",
  register,
  resolveInfo: resolve540NRInfo,
});
