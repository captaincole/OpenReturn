/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form8582CopyCount, PART_9_PAGES } from "./copies.js";
import { resolve8582Info } from "./resolveInfo.js";

export const form8582Spec = makeFormSpec({
  formId: "form-8582",
  shortId: "8582",
  displayName: "Form 8582",
  relativeDir: "federal/8582",
  register,
  resolveInfo: resolve8582Info,
  // A separate copy of Part IX for each activity with losses on two or more forms (copies.ts).
  copies: {
    count: (info) => form8582CopyCount(info),
    select: (info, index) => info && { ...info, form8582CopyIndex: index },
    laterCopyPages: PART_9_PAGES,
  },
});
