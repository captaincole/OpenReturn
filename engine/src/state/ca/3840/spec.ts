/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3840Info } from "./resolveInfo.js";

export const form3840Spec = makeFormSpec({
  formId: "form-3840",
  shortId: "3840",
  displayName: "FTB 3840",
  relativeDir: "state/ca/3840",
  register,
  resolveInfo: resolve3840Info,
  /* "File a separate form FTB 3840 for each such exchange" (ca-3840-inst-2025::sec::g-multiple-exchanges::b01). */
  copies: {
    count: (info) => info?.form3840Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form3840: info.form3840Copies?.[index] },
  },
});
