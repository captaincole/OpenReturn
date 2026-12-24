import type { AnnualizedPeriodFactValue, WaiverRequest } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { DayNumber } from "./dates.js";
import type { DatedPayment } from "./penaltyWorksheet.js";

/* The answers Form 2210 reads, from the facts (resolveInfo.ts). */
export interface Form2210Answers {
  /* Estimated tax payments and the applied 2024 overpayment: whole dollars on their counted days. */
  estimatedPayments: DatedPayment[];
  /* The 2024 tax (prior_year.federal_tax); undefined with no 12-month 2024 return or no answer. */
  priorYearTax?: number;
  priorYearAgi?: number;
  noTwelveMonthReturn: boolean;
  /* With no 12-month 2024 return: the no-liability exception (prior_year.no_liability_full_year_resident). */
  noLiabilityFullYearResident?: boolean;
  jointReturn2024?: boolean;
  waiver?: { request: WaiverRequest; amount?: number };
  /* Box D: withholding on its counted days, as stated; it must add up to line 6. */
  datedWithholding?: DatedPayment[];
  /* The day the return was filed and its balance paid (estimated_tax_penalty.return_filed_and_paid_on). */
  returnFiledAndPaidOn?: DayNumber;
  /* Box C: Schedule AI columns (a)–(c), present only when all three are stated. */
  annualizedPeriods?: AnnualizedPeriodFactValue[];
  /* Some periods are stated and some are not: the form waits for the rest. */
  annualizedPeriodsIncomplete: boolean;
  /*
   * The applicable net tax liability of a 2025 section 1062(a) election
   * (farmer_estimated_tax.section_1062_net_tax_liability); undefined with none.
   */
  section1062NetTaxLiability?: number;
  /* The day its income is included (farmer_estimated_tax.section_1062_income_date), for Schedule AI line 14. */
  section1062IncomeDay?: DayNumber;
  /* Farm income is on the return and the two-thirds test is not answered (2210-f/farmerTest.ts). */
  farmerTestWaits: boolean;
  /* A new spouse's 2024 tax or adjusted gross income is not known, so lines 8 and 9 and the boxes are the CPA's. */
  priorYearLeftToCpa?: boolean;
}

export interface Form2210FilingInfo extends BaseFilingInfo {
  /* Form 1040 line 26: 2025 estimated tax payments and the 2024 overpayment applied; undefined with none. */
  estimatedTaxPaid?: number;
  form2210?: Form2210Answers;
  /* Why the form cannot be figured from the answers (a date that cannot be read). */
  form2210Gap?: string;
}
