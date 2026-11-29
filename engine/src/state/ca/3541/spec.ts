/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3541Info } from "./resolveInfo.js";

export const form3541Spec = makeFormSpec({
  formId: "form-3541",
  shortId: "3541",
  displayName: "FTB 3541",
  relativeDir: "state/ca/3541",
  register,
  resolveInfo: resolve3541Info,
  /* "Report each certificate on a separate form FTB 3541" (ca-3541-inst-2025::sec::specific-line-instructions::b01). */
  copies: {
    count: (info) => Math.max(1, info?.filmCertificates?.length ?? 1),
    select: (info, index) => info && { ...info, form3541CopyIndex: index },
  },
});
