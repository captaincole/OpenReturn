import type { TerritorySourceAmounts } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5074PartI, Form5074PartIII } from "./lines.js";

/* One column of Form 5074: column A is Guam, column B is the CNMI. */
export interface Form5074Column {
  amounts: TerritorySourceAmounts;
  partI: Form5074PartI;
  partIII: Form5074PartIII;
  /* Lines 21 to 23 wait: line 6 or 12 holds an amount and no self-employment income is stated. */
  waitsForSelfEmploymentIncome: boolean;
}

export interface Form5074 {
  guam?: Form5074Column;
  cnmi?: Form5074Column;
  /*
   * The form files only with AGI of $50,000 or more (Form 1040 line 11a,
   * irs-5074-form-2025::sec::future-developments::b01). True when the facts
   * file the form; an explicit decision files it whatever the AGI.
   */
  checksAgi: boolean;
  /* Joint return where the spouse made traditional IRA contributions (Schedule 1 line 20 omits them). */
  hasSpouseIraContributions?: boolean;
}

export interface Form5074FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file or has no fact to fill it from. */
  form5074?: Form5074;
}
