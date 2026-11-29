/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3803Info } from "./resolveInfo.js";

export const form3803Spec = makeFormSpec({
  formId: "form-3803",
  shortId: "3803",
  displayName: "FTB 3803",
  relativeDir: "state/ca/3803",
  register,
  resolveInfo: resolve3803Info,
  /* One form per child (ca-3803-inst-2025::sec::c-how-to-make-the-election::b01). */
  copies: {
    count: (info) => info?.form3803Children?.length ?? 1,
    select: (info, index) => info && { ...info, form3803CopyIndex: index },
  },
});
