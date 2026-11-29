/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { rowsByForm } from "./lines.js";
import { resolve3804CRInfo } from "./resolveInfo.js";

export const form3804CRSpec = makeFormSpec({
  formId: "form-3804-cr",
  shortId: "3804-cr",
  displayName: "FTB 3804-CR",
  relativeDir: "state/ca/3804-cr",
  register,
  resolveInfo: resolve3804CRInfo,
  /* Ten entities per form; "use additional forms FTB 3804-CR" (ca-3804cr-inst-2025::sec::line-1-column-c-pte-elective-tax-credit-s::b01). */
  copies: {
    count: (info) => rowsByForm(info?.pteCreditRows ?? []).length,
    select: (info, index) => info && { ...info, form3804CrCopyIndex: index },
  },
});
