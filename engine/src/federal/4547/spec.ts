/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4547Info } from "./resolveInfo.js";

export const form4547Spec = makeFormSpec({
  formId: "form-4547",
  shortId: "4547",
  displayName: "Form 4547",
  relativeDir: "federal/4547",
  register,
  resolveInfo: resolve4547Info,
  // One form per elector and two children (irs-4547-inst-2025::sec::part-ii-child-s-information::b01).
  copies: {
    count: (info) => Math.max(1, info?.form4547Copies?.length ?? 0),
    select: (info, index) => info && { ...info, form4547CopyIndex: index },
  },
});
