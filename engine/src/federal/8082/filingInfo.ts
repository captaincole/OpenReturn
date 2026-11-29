import type { InconsistentEntityType, ParsedInconsistentTreatment } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { K1Boxes } from "./lines.js";

/* One notice of inconsistent treatment, with what the form reads from its K-1. */
export interface Form8082Notice {
  key: string;
  value: ParsedInconsistentTreatment;
  /* The answers the fact lacks, and "entityType" when neither the K-1 nor the fact says it. */
  missing: string[];
  /* The named K-1 on this return: its title and boxes. */
  k1?: K1Boxes;
  /* A K-1 is named and not recorded yet. */
  k1Waiting: boolean;
  /* Line 2: from the K-1's form, else stated. */
  entityType?: InconsistentEntityType;
  /* Line 3: the K-1's EIN, else stated; 9 digits. */
  entityEin?: string;
  /* On a joint return, the K-1 is the spouse's: the header shows the spouse's number. */
  spouseOwnsK1: boolean;
  /* Why the content lines are gaps: the notice cannot be filed on this return. */
  gap?: string;
}

/* One printed Form 8082: a notice, and the first of its items on this copy (0, 4, 8, ...). */
export interface Form8082Copy {
  notice: Form8082Notice;
  firstItem: number;
}

export interface Form8082FilingInfo extends BaseFilingInfo {
  /*
   * One Form 8082 for each pass-through entity, and one more for each further
   * four items of it (irs-8082-inst-2025::sec::how-many-forms-to-complete::b01),
   * in the order the notices are recorded.
   */
  form8082Copies?: Form8082Copy[];
  /* Why the content lines are gaps: the decision files the form with no notice to print. */
  form8082Gap?: string;
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form8082CopyIndex?: number;
}
