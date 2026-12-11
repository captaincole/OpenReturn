/*
 * FTB 3808, the Manufacturing Enhancement Area (MEA) credit summary. The MEA
 * designation expired on December 31, 2012: no hiring credit arises for an
 * employee hired after it, but "The taxpayer can claim the credit carryover
 * from prior years" (ca-3808-booklet-2025::sec::expired-mea::b01). No document
 * prints these amounts: the taxpayer states them from last year's FTB 3808
 * and from the booklet's worksheets, which stay with the taxpayer's records
 * ("Keep all completed worksheets and supporting documents for your records",
 * ::how-to-claim-the-credit-carryover::b02).
 *
 * Three inputs, one business ("Attach a separate form FTB 3808 for each
 * business you operate or invest in", ::how-to-claim-the-credit-carryover::b01;
 * the engine fills one form, state/ca/3808/QUESTIONS.md):
 * - the business (the SIC code, items B to H and Worksheet I, Section A);
 * - the income rows of Worksheet I, Section B (the MEA business income);
 * - last year's hiring credit carryover.
 */

type FactRow = { key: string; value: unknown; category: string };

/* One factor of Worksheet I, Section A: the total in California and in the former MEA. */
export interface CaMeaFactor {
  /* Column (a): "Total within California". */
  california: number;
  /* Column (b): "Total within the former MEA". */
  mea: number;
}

/* The SIC code, items B to H and Worksheet I, Section A. */
export interface CaMeaBusinessFactValue {
  /*
   * The qualified taxpayer's four-digit SIC code: "Enter the SIC code of the
   * establishment that qualifies you to take this credit"
   * (::standard-industrial-classification-sic-and-principal-business-activity-pba-codes::b01).
   */
  sicCode: string;
  /* Item B: the name of the MEA business. */
  businessName: string;
  /* Item C: the address (actual location) where the business is conducted. */
  businessAddress: string;
  /* Item D: the former MEA, Brawley or Calexico (::former-manufacturing-enhancement-area-designation::b01). */
  meaName: string;
  /*
   * True: the taxpayer operates the business (a sole proprietor), and items E
   * to H are completed. False: an investor of a pass-through entity, who
   * completes "items A through D" only (::form-ftb-3808-instructions-for-items-a-through-h::b01).
   */
  operatesBusiness: boolean;
  /* Item E: the six-digit principal business activity code (federal Schedule C line B). */
  principalBusinessActivityCode?: string;
  /* Item F: the total number of employees in the former MEA. */
  employees?: number;
  /* Item G: the gross annual receipts of the business. */
  grossReceipts?: number;
  /* Item H: the total asset value of the business. */
  totalAssets?: number;
  /*
   * Worksheet I: the business operates solely within one former MEA, with all
   * its property and payroll there; Section A line 4 is then 1.00
   * (::instructions-for-worksheet-i-income-or-loss-apportionment-manufacturing-enhancement-area::b01).
   */
  whollyWithinMea?: boolean;
  /* Worksheet I, Section A, "Total property values" (average yearly value, at original cost). */
  property?: CaMeaFactor;
  /* Worksheet I, Section A, line 2, "Total payroll". */
  payroll?: CaMeaFactor;
  /*
   * True when the business is a disregarded entity of the taxpayer (a single
   * member LLC): the carryover is then limited to the regular tax with the
   * entity's income less the regular tax without it (::other-limitations::b01).
   */
  throughDisregardedEntity?: boolean;
}

/*
 * The line of Worksheet I, Section B that a row fills
 * (::part-i-individual-income-and-expense-items-see-instructions::b01 to
 * ::part-iii-taxpayer-s-trade-or-business-see-instructions::b01): line 1
 * wages, line 2 employee business expenses, line 4 a pass-through entity,
 * lines 6 to 9 the taxpayer's trade or business (Schedule C, Schedule E
 * rentals, Schedule F, other), lines 11 and 12 business gains and losses
 * (Schedule D, Schedule D-1).
 */
export type CaMeaIncomeLine =
  | "wages"
  | "employee_business_expenses"
  | "pass_through"
  | "schedule_c"
  | "schedule_e"
  | "schedule_f"
  | "other_business"
  | "schedule_d"
  | "schedule_d1";

export interface CaMeaIncomeRow {
  line: CaMeaIncomeLine;
  /* What the row is: the employer, the entity, the business. */
  description: string;
  /*
   * Column (a): the California amount, with cents; a loss or an expense is
   * negative. Disaster losses are left out ("Do not include disaster losses in
   * any amounts used in the table", ::section-b-income-or-loss-apportionment::b01).
   * A pass-through row holds the K-1's trade or business income, as in the
   * booklet's example (::part-ii-pass-through-income-or-loss::b02).
   */
  amount: number;
  /*
   * Column (b) for wages and employee business expenses (the share of time
   * worked in the former MEA, ::part-i-individual-income-and-expense-items::b01)
   * and for a pass-through entity (the entity's MEA apportionment percentage,
   * ::part-ii-pass-through-income-or-loss::b02), as a decimal from 0 to 1. The
   * trade or business lines take Section A line 4 when omitted
   * (::part-iii-taxpayer-s-trade-or-business::b02), or 1 when that activity or
   * asset was conducted or used entirely within the former MEA (::b01).
   */
  percentage?: number;
}

export const CA_MEA_KEYS = {
  /* A CaMeaBusinessFactValue. */
  business: "ca_mea.business",
  /* A list of CaMeaIncomeRow; an empty list is an answer (no MEA business income). */
  businessIncome: "ca_mea.business_income",
  /*
   * Schedule Z line 6B column (b): "the total prior year carryover credit from
   * prior year's Schedule Z, Part II, line 6B, column (g)"
   * (::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b01).
   * A number; 0 when none.
   */
  hiringCreditCarryover: "prior_year.ca_mea_hiring_credit_carryover",
  /*
   * A boolean: a prior-year carryover on Schedule Z line 6B column (b)
   * includes a credit generated before January 1, 2016. The 10-year carryover
   * period (::expired-mea-credits-carryover-period::b01, ::credit-limitations::b01)
   * means 2014-or-earlier credits expired before 2025 (unless extended by
   * prior $5,000,000 limitation years) and 2015-vintage credits expire after
   * 2025; true asks hiringCreditPeriodParts. Absent: the carryover is from
   * 2016 or 2017.
   */
  carryoverPre2016: "ca_mea.carryover_pre_2016",
  /*
   * A CaCreditCarryoverPeriodParts of hiringCreditCarryover: asked when
   * carryoverPre2016 is true (the parts that ran out before 2025 and that end
   * with 2025).
   */
  hiringCreditPeriodParts: "prior_year.ca_mea_hiring_credit_period_parts",
} as const;

export const CA_MEA_CATEGORY = "other";

const INCOME_LINES: ReadonlySet<string> = new Set<CaMeaIncomeLine>([
  "wages",
  "employee_business_expenses",
  "pass_through",
  "schedule_c",
  "schedule_e",
  "schedule_f",
  "other_business",
  "schedule_d",
  "schedule_d1",
]);

const finiteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

function isIncomeRow(value: unknown): value is CaMeaIncomeRow {
  const row = value as Partial<CaMeaIncomeRow> | null;
  return (
    typeof row === "object" &&
    row !== null &&
    typeof row.line === "string" &&
    INCOME_LINES.has(row.line) &&
    finiteNumber(row.amount) &&
    (row.percentage === undefined || finiteNumber(row.percentage))
  );
}

/* The stated income rows in the order recorded; undefined when the answer is not recorded. */
export function getCaMeaIncomeRows(facts: ReadonlyArray<FactRow>): CaMeaIncomeRow[] | undefined {
  const fact = facts.find((row) => row.key === CA_MEA_KEYS.businessIncome);
  if (fact === undefined || !Array.isArray(fact.value)) return undefined;
  return fact.value.filter(isIncomeRow);
}
