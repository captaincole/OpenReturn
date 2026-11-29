/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118Info } from "./resolveInfo.js";

/* Schedule H is on catalog pages 7 to 11 (PDF pages 8 to 12), "Complete only once for all categories of income". */
const PAGES_OF_EACH_CATEGORY = [0, 1, 2, 3, 4, 5, 6];

export const form1118Spec = makeFormSpec({
  formId: "form-1118",
  shortId: "1118",
  displayName: "Form 1118",
  relativeDir: "federal/1118",
  register,
  resolveInfo: resolve1118Info,
  /*
   * "Compute a separate foreign tax credit (using a separate Form 1118) for
   * each applicable separate category" (irs-1118-inst-2025::sec::categories-of-income::b01):
   * one copy for each category fact, the summary copy first (figures.ts). Part
   * III and Schedule H print on the summary copy only; each later copy
   * prints pages 1 to 7.
   */
  copies: {
    count: (info) => Math.max(1, info?.form1118?.copies.length ?? 1),
    select: (info, index) => info && { ...info, form1118CopyIndex: index },
    laterCopyPages: PAGES_OF_EACH_CATEGORY,
  },
});
