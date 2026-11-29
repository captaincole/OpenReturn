import type { CloserConnectionFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/*
 * How the form is sent: "If you are filing a 2025 Form 1040-NR, attach Form
 * 8840 to it ... If you do not have to file a 2025 tax return, mail Form 8840"
 * by itself (irs-8840-form-2025::sec::when-and-where-to-file::b01). The engine
 * prepares Form 1040 only, so "with_form_1040" is the case it cannot print
 * (resolveInfo.ts, DECISIONS.md 8840-1). "waiting": Cade has not decided
 * whether a federal return is filed.
 */
export type Form8840Sending = "by_itself" | "with_form_1040" | "waiting";

export interface Form8840FilingInfo extends BaseFilingInfo {
  /* One Form 8840 for each person whose claim files, the taxpayer's first. */
  form8840Claims?: CloserConnectionFact[];
  form8840Sending?: Form8840Sending;
  /* Why every field is a gap: the form files next to Form 1040, or files by decision with no claim. */
  form8840Gap?: string;
  /* Which claim this copy is for (renderCopies sets it); absent means the first. */
  form8840CopyIndex?: number;
}
