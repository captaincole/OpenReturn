/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form8824CopyCount } from "./printed.js";
import { resolve8824Info } from "./resolveInfo.js";

export const form8824Spec = makeFormSpec({
  formId: "form-8824",
  shortId: "8824",
  displayName: "Form 8824",
  relativeDir: "federal/8824",
  register,
  resolveInfo: resolve8824Info,
  // One Form 8824 for each exchange, and for each Part IV sale beyond them (federal/8824/printed.ts).
  copies: {
    count: (info) => form8824CopyCount(info?.form8824Totals),
    select: (info, index) => info && { ...info, form8824CopyIndex: index },
  },
});
