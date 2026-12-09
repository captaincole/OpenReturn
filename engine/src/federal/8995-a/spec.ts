/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { copyCountForBusinesses } from "./lines.js";
import { resolve8995AInfo } from "./resolveInfo.js";

export const form8995ASpec = makeFormSpec({
  formId: "form-8995-a",
  shortId: "8995-a",
  displayName: "Form 8995-A",
  relativeDir: "federal/8995-a",
  register,
  resolveInfo: resolve8995AInfo,
  /*
   * "If there are four or more trades or businesses, include line 15 amounts
   * from all trades or businesses and complete line 16 only on the first page.
   * Leave line 16 blank on the attached statements"
   * (irs-8995a-inst-2025::sec::line-16::b01). Each later copy prints Parts I–III
   * for the next three businesses and leaves line 16 and Part IV blank.
   */
  copies: {
    count: (info) => copyCountForBusinesses(info?.qbiBusinesses?.length ?? 0),
    select: (info, index) => info && { ...info, form8995ACopyIndex: index },
  },
});
