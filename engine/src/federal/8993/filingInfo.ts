import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Unsupported } from "../../types.js";
import type { Form8993PartIII } from "./deduction.js";
import type { Form8993PartI, Form8993PartII } from "./lines.js";

/* An upstream form's state when it cannot yet supply a Part III amount. */
export type Form8993Upstream = Unsupported | "waits";

/* The lines of the return's one Form 8993. Parts I and II are undefined when they are not filled. */
export interface Form8993Lines {
  partI?: Form8993PartI;
  partII?: Form8993PartII;
  partIII: Form8993PartIII;
  /* Set when the fact states Part I or II on an individual's return (decision 8993-3): those lines are unsupported. */
  corporatePartsUnsupported?: string;
  /* Form 8992 Part II line 5 waits or has a gap: affects lines 22, 23, 25–27, and 29. */
  giltiUpstream?: Form8993Upstream;
  /* Form 1118 Schedule A col 3(b) ("951A" / "RBT 951A") waits or has a gap: affects line 29. */
  section78Upstream?: Form8993Upstream;
}

/*
 * The Form 8993 of the return. Form 1040 line 16 reads lines 24 and 29 for
 * the tax of a section 962 election (federal/section962Tax.ts).
 */
export interface Form8993FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file, or files by decision with no section 250 fact yet. */
  form8993?: Form8993Lines;
}
