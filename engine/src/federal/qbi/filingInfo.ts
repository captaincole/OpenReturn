/* The QBI slots Form 8995 and Form 8995-A both read; resolveQbiInfo fills them. */

import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form461FilingInfo } from "../461/filingInfo.js";
import type { Form7206FilingInfo } from "../7206/filingInfo.js";
import type { Schedule1AFilingInfo } from "../schedule-1-a/filingInfo.js";
import type { PropertyColumn, RentalProperty } from "../schedule-e/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";

/* One QBI trade or business on this return: a column of Parts I and II. */
export interface QbiBusiness {
  factKey: string;
  /*
   * A Schedule C business, a rental or royalty property that is a trade or
   * business (Schedule E, or a Form 4835 farm rental), or a K-1's section 199A
   * statement (passThrough).
   */
  kind: "business" | "rental" | "passThrough";
  /* A rental's column on Schedule E Part I; undefined for a Form 4835 farm rental. */
  scheduleEColumn?: PropertyColumn;
  /*
   * A Form 4835 farm rental's QBI (qbi/farmRentals.ts): its line 32 or 34c;
   * undefined while it waits, and for every other business.
   */
  farmRentalQbi?: number;
  owner: "taxpayer" | "spouse";
  /* Line 1(a): Schedule C line C, else line A; a rental's street address, else its type. */
  name: string;
  ein?: string;
  specifiedService?: boolean;
  /* Schedule C line 31; undefined while it is blank, and for a rental (Schedule E is read). */
  netProfit?: number;
  /*
   * A K-1's QBI as its section 199A statement gives it, scaled to the part of
   * the business losses the limits allow; undefined while the K-1 waits.
   */
  statementQbi?: number;
  /*
   * Form 8995 line 3 or Schedule C (Form 8995-A) line 2: the qualified part
   * of a carried K-1 loss allowed this year, a nonnegative amount, unrounded.
   */
  priorYearQbiLoss?: number;
  /* A carried loss whose qualified part is unknown, independent of this year's QBI. */
  priorYearQbiLossGap?: string;
  /*
   * The part of the owner's Schedule SE line 13 this business carries, 0 to 1,
   * in proportion to gross income (schedule-se/activityShares.ts): 1 for the
   * owner's only business, 0 for a business that is not on Schedule SE.
   * Undefined while a gross income waits, and for a rental or a K-1.
   */
  selfEmploymentShare?: number;
  /* Schedule 1 line 16 (self-employed plan contributions) this business's QBI takes off, cents kept. */
  retirementPlanDeduction?: number;
  /* Why the engine does not figure this business's QBI, or undefined. */
  qbiGap?: string;
  /* Form 4797's ordinary gain or loss on the property of this business or rental (qbi/form4797.ts). */
  form4797Ordinary?: number;
  /* A Form 4797 sale does not name its business yet: the QBI waits. */
  form4797Waits?: boolean;
  /* Line 4: W-2 wages the business paid; undefined while unanswered. */
  w2WagesPaid?: number;
  /* Line 7: UBIA of qualified property; undefined while unanswered. */
  qualifiedPropertyUbia?: number;
  /*
   * A farm's Form 1099-PATR box 7 qualified payments (0 for a farm that is no
   * patron); undefined for every other business and while unanswered. Above 0,
   * the farm is a column of Schedule D (Form 8995-A).
   */
  qualifiedPayments?: number;
  /* Schedule D (Form 8995-A) lines 2 and 4: the stated allocations to the qualified payments. */
  qbiAllocableToQualifiedPayments?: number;
  w2WagesAllocableToQualifiedPayments?: number;
  /* Form 8995-A line 38: the farm's Form 1099-PATR box 6 (0 with no qualified payments); undefined while unanswered. */
  section199AgDeduction?: number;
}

/*
 * Form 461's slots: an excess business loss holds QBI lines (qbi/excessBusinessLoss.ts).
 * Form 7206's plans: a business's QBI takes off its health insurance deduction (qbi/lines.ts).
 * Schedule 1-A's rows: a business's QBI takes off its tips deducted under section 224.
 * Schedule SE's people: a business's QBI takes off its part of its owner's line 13.
 */
export interface QbiFilingInfo
  extends
    BaseFilingInfo,
    Pick<Form461FilingInfo, "form461">,
    Pick<Form7206FilingInfo, "form7206Plans" | "form7206Line5" | "form2555Filers">,
    Pick<Schedule1AFilingInfo, "schedule1A">,
    Pick<ScheduleSEFilingInfo, "scheduleSEPeople"> {
  /** Form 8995 line 6, Form 8995-A line 28: 1099-DIV box 5 and K-1 section 199A dividends, cents kept. */
  qualifiedReitDividends?: number;
  /** Why a K-1's section 199A dividends are not known (an unsupported K-1); lines 6 and 28 show it. */
  qualifiedReitDividendsGap?: string;
  /** A K-1 with a section 199A item waits on an answer, so lines 6 and 28 wait too. */
  qualifiedReitDividendsWaits?: boolean;
  /* The QBI rentals (Schedule E, then Form 4835), then the Schedule C businesses, then the K-1 statements, in fact order; undefined with none. */
  qbiBusinesses?: QbiBusiness[];
  /* Schedule SE must-file: false means no deductible SE tax. */
  qbiScheduleSEFiled?: boolean;
  /* Schedule E's columns (its resolver fills them); a QBI rental reads its property. */
  rentalProperties?: RentalProperty[];
}
