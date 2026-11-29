/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6252Info } from "./resolveInfo.js";

export const form6252Spec = makeFormSpec({
  formId: "form-6252",
  shortId: "6252",
  displayName: "Form 6252",
  relativeDir: "federal/6252",
  register,
  resolveInfo: resolve6252Info,
  // One Form 6252 for each installment sale (federal/6252/totals.ts).
  copies: {
    count: (info) => info?.form6252Totals?.forms.length ?? 1,
    select: (info, index) => info && { ...info, form6252CopyIndex: index },
    // Pages 2–4 are the instructions: a later copy appends the form's page only.
    laterCopyPages: [0],
  },
});
