import type { MarketplaceCoverageAmounts, QsehraMonth } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8814Totals } from "../8814/filingInfo.js";
import type { Receipt } from "../passThrough/receipts.js";

export interface Form8962FilingInfo extends BaseFilingInfo {
  /** Line A: an MFS filer who qualifies for Exception 2 (domestic abuse or spousal abandonment). */
  ptcMfsException?: boolean;
  /** Line 9: the taxpayer allocates policy amounts (Part IV) or uses the year-of-marriage calculation (Part V). */
  ptcAllocatesPolicyOrMarriageCalc?: boolean;
  /** How many Forms 1095-A the taxpayer has. */
  marketplaceStatementCount?: number;
  /** Form 1095-A line 33, columns A–C, added over every Form 1095-A. */
  marketplaceAnnualTotals?: MarketplaceCoverageAmounts;
  /** Form 1095-A lines 21–32, columns A–C, January first, added over every Form 1095-A. */
  marketplaceMonthlyTotals?: MarketplaceCoverageAmounts[];
  /** Per month, January first: the Forms 1095-A with a column A or B amount that month. */
  marketplaceMonthlyStatementCounts?: number[];
  /**
   * Line 10 "Yes" test from the documents: every Form 1095-A covers all 12
   * months, columns A and B are each the same every month, and January coverage
   * did not begin after January 1.
   */
  marketplaceSameEveryMonth?: boolean;
  /** Per month, January first: dated Form 1095-A coverage started after the 1st of the month. */
  marketplaceMonthStartedAfterFirst?: boolean[];
  /** Coverage that began after the 1st was effective on a birth, adoption, foster placement or court-order date (26 CFR 1.36B-3(c)(2)). */
  ptcEnrolledOnEventDate?: boolean;
  /** Optional monthly SLCSP overrides (12 entries, January first) from PREMIUM_TAX_CREDIT_KEYS. */
  applicableSlcspMonthly?: ReadonlyArray<number | undefined>;
  /** Highest-FPL state across home address, Form 1095-A addresses, and optional override (AK > HI > 48/DC). */
  ptcPovertyLineState?: string;
  /** W-2 box 12 code FF reports a positive QSEHRA permitted benefit (Pub. 974). */
  hasQsehra?: boolean;
  /** The months the QSEHRA was provided, with their amounts (PREMIUM_TAX_CREDIT_KEYS.qsehra); undefined while unanswered. */
  qsehraMonths?: QsehraMonth[];
  /** Whether the taxpayer can be claimed as a dependent on another person's return. */
  claimableTaxpayer?: boolean;
  /** Whether the MFJ spouse can be claimed as a dependent on another person's return. */
  claimableSpouse?: boolean;
  /** Dependents the taxpayer claims (tax family size, line 1). */
  dependentCount?: number;
  /** Line 2b: the stated modified AGI of the dependents who must file a return, 0 when none must or none is claimed; undefined while unanswered. */
  dependentsModifiedAgi?: number;
  /* Line 2b: each child's income on Form 8814 (8814/resolveInfo.ts). */
  form8814Totals?: Form8814Totals;
  /* Form 1040 line 2a's Schedule K-1 part (1040/resolveInfo.ts): line 2a waits while it waits. */
  passThroughTaxExemptInterest?: Receipt;
}
