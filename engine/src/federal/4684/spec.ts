/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import type { Form4684FilingInfo } from "./filingInfo.js";
import { resolve4684Info } from "./resolveInfo.js";

/*
 * One copy per Section A event (page 1), per Section B Part I (page 2: the
 * Section C losses first, then the casualties) and per Section C scheme (page
 * 3), whichever is most; copy n carries the n-th of each.
 */
function copyCount(info: Form4684FilingInfo | undefined): number {
  return Math.max(
    1,
    info?.casualtyEvents?.length ?? 0,
    info?.form4684SectionB?.partsI.length ?? 0,
    info?.ponziThefts?.length ?? 0,
  );
}

export const form4684Spec = makeFormSpec({
  formId: "form-4684",
  shortId: "4684",
  displayName: "Form 4684",
  relativeDir: "federal/4684",
  register,
  resolveInfo: resolve4684Info,
  copies: {
    count: copyCount,
    select: (info, index) => info && { ...info, form4684CopyIndex: index },
  },
});
