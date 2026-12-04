import type { BaseFilingInfo } from "../../filingInfo.js";
import type { AdoptionAddBack } from "./line9Gaps.js";
import type { Line6Worksheet, PhaseOutLimits } from "./lines.js";

/* One row of line 1: column (a) and the two lines of column (b). */
export interface Line1Row {
  studentName: string;
  institutionName: string;
  institutionAddress: string;
}

export interface SavingsBondExclusion {
  rows: Line1Row[];
  /* Lines 2 and 3, whole dollars. */
  line2: number;
  line3: number;
  /* The Line 6 Worksheet over the qualified bonds; undefined when none was cashed. */
  worksheet?: Line6Worksheet;
  /* Line 10 and the line 12 divisor; undefined while the filing status is missing or married filing separately. */
  limits?: PhaseOutLimits;
  marriedFilingSeparately: boolean;
  /* Why the engine cannot figure line 9 (line9Gaps.ts); lines 9 and 11–14 are unsupported then. */
  line9Gap?: string;
  /* A traditional IRA contribution with no gap: line 9 waits for Schedule 1 line 20. */
  readsIraDeduction?: boolean;
  /*
   * Schedule 1 line 11 before this exclusion, whole dollars: "do not reduce
   * your educator expenses, if any, by the amount on Form 8815, line 14"
   * (irs-8815-form-2025::sec::step-action::b02). Undefined with none stated.
   */
  line9EducatorExpenses?: number;
  /* Form 8839 Part III's excluded benefits, added back on line 9 (line9Gaps.ts). */
  adoption?: AdoptionAddBack;
  /*
   * A bona fide resident of Puerto Rico: the income excluded (section 933), whole
   * dollars, added on line 9; "waits" while the residence fact has no amount.
   */
  puertoRicoExcluded?: number | "waits";
}

export interface Form8815FilingInfo extends BaseFilingInfo {
  savingsBondExclusion?: SavingsBondExclusion;
}
