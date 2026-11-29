/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8863Info } from "./resolveInfo.js";

export const form8863Spec = makeFormSpec({
  formId: "form-8863",
  shortId: "8863",
  displayName: "Form 8863",
  relativeDir: "federal/8863",
  register,
  resolveInfo: resolve8863Info,
  /* One page 2 per student, and one more per pair of further institutions; page 1 prints once. */
  copies: {
    count: (info) => info?.form8863?.pages.length ?? 1,
    select: (info, index) => info && { ...info, form8863CopyIndex: index },
    laterCopyPages: [1],
  },
});
