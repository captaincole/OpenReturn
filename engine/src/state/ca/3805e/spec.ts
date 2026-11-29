/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3805EInfo } from "./resolveInfo.js";

export const form3805ESpec = makeFormSpec({
  formId: "form-3805e",
  shortId: "3805e",
  displayName: "FTB 3805E",
  relativeDir: "state/ca/3805e",
  register,
  resolveInfo: resolve3805EInfo,
  // One FTB 3805E for each installment sale with a form this year (3805e/totals.ts).
  copies: {
    count: (info) => info?.form3805ETotals?.forms.length ?? 1,
    select: (info, index) => info && { ...info, form3805ECopyIndex: index },
  },
});
