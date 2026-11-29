/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3821Info } from "./resolveInfo.js";

export const form3821Spec = makeFormSpec({
  formId: "form-3821",
  shortId: "3821",
  displayName: "FTB 3821",
  relativeDir: "state/ca/3821",
  register,
  resolveInfo: resolve3821Info,
  /*
   * "Complete a separate form FTB 3821 for the credit generated and for each
   * Schedule K-1 with credit received from a PTE"
   * (ca-3821-inst-2025::sec::specific-line-instructions::b01): one copy per form.
   */
  copies: {
    count: (info) => Math.max(1, info?.cannabisEquityForms?.length ?? 1),
    select: (info, index) => info && { ...info, form3821CopyIndex: index },
  },
});
