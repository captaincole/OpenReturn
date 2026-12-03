import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8814FilingInfo } from "../8814/filingInfo.js";
import type { ScheduleBFilingInfo } from "../schedule-b/filingInfo.js";
import type { DispositionsInfo } from "./lines.js";
import type { Figured } from "./otherIncome.js";

/*
 * Line 4a also reads Form 8814's totals and Schedule B's payer lists (whether
 * Form 1040 lines 2b and 3b have a source); lines 4d and 4e the forms that
 * send Schedule D lines 4 and 11.
 */
export interface Form4952FilingInfo
  extends
    BaseFilingInfo,
    Pick<Form8814FilingInfo, "form8814Totals">,
    Pick<
      ScheduleBFilingInfo,
      "interestPayers" | "dividendPayers" | "passThroughInterest" | "passThroughDividends"
    >,
    DispositionsInfo {
  /** Line 1. */
  investmentInterestPaid?: number;
  /** Who Must File's exception: the interest is deducted on Schedule A line 9 without the form. */
  noFormException?: boolean;
  /** Line 2: last year's Form 4952 line 7. */
  disallowedInterestCarryover?: number;
  /** Line 4g: the amount of qualified dividends and net capital gain elected as investment income. */
  electedQualifiedDividendsAndGain?: number;
  /** Line 5. */
  investmentExpenses?: number;
  /** Line 4a: portfolio royalties and a trust's other portfolio income (otherIncome.ts). */
  form4952OtherIncome?: Figured;
  /** Line 5: the Schedule E expenses of the portfolio royalties (otherIncome.ts). */
  form4952RoyaltyExpenses?: Figured;
}
