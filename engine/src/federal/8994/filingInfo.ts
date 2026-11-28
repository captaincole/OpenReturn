import type { PaidLeavePolicyFactValue } from "../../facts/kinds/paidFamilyLeave.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Unsupported } from "../../types.js";
import type { Form3800FilingInfo } from "../3800/filingInfo.js";

/* One business or farm that paid the leave wages, with its share of line 1. */
export interface Form8994Employer {
  key: string;
  /* The activity's name, for Form 8582-CR when the credit is passive. */
  name: string;
  credit: number;
  /* The owner did not materially participate (Schedule C line G, Schedule F line E): a passive credit. */
  passive: boolean;
}

export interface Form8994Figures {
  /* Questions A, B and D; undefined while the policy fact waits (missingInputs). */
  policy?: PaidLeavePolicyFactValue;
  /* Question C: leave was paid to at least one qualifying employee. */
  paidQualifyingLeave: boolean;
  /* Undefined while an answer waits, or when a "No" stops the form. */
  line1?: number | Unsupported;
  employers: Form8994Employer[];
}

/* Line 2 reads the pass-through credits Form 3800 holds for its Part III line 4j. */
export interface Form8994FilingInfo
  extends BaseFilingInfo, Pick<Form3800FilingInfo, "form3800Sources"> {
  /* Undefined while Form 8994 does not file. */
  form8994?: Form8994Figures;
}
