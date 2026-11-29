import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8993PartIII } from "./deduction.js";
import type { Form8993PartI, Form8993PartII } from "./lines.js";

/* The lines of the return's one Form 8993. Parts I and II are undefined when they are not filled. */
export interface Form8993Lines {
  partI?: Form8993PartI;
  partII?: Form8993PartII;
  partIII: Form8993PartIII;
  /* Set when the fact states Part I or II on an individual's return (decision 8993-3): those lines are unsupported. */
  corporatePartsUnsupported?: string;
}

/*
 * The Form 8993 of the return. No other form reads it: the engine does not
 * compute the tax of a section 962 election (QUESTIONS.md, "Proposals for a
 * discussion"), so the deduction reaches no line of Form 1040.
 */
export interface Form8993FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file, or files by decision with no section 250 fact yet. */
  form8993?: Form8993Lines;
}
