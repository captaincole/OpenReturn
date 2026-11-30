import type { Form8283Copy } from "./copies.js";
import type { Form8283FilingInfo } from "./filingInfo.js";

/* The Form 8283 being printed: renderCopies sets the index; absent means the first. */
export const copyOf = (info: Form8283FilingInfo): Form8283Copy | undefined =>
  info.form8283Copies?.[info.form8283CopyIndex ?? 0];
