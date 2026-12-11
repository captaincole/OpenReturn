/*
 * FTB 3820, the High-Road Cannabis Tax Credit (HRCTC): 25% of the qualified
 * expenditures of a commercial cannabis business with a Type-10 (retailer) or
 * Type-12 (micro-business) license, at most $250,000 a year, for taxable years
 * 2023 to 2027 (ca-3820-inst-2025::sec::general-information::b01). The
 * business must request a tentative credit reservation (TCR) from the FTB
 * (::d-tentative-credit-reservation::b01). No official document carries these
 * amounts: the business states them from its payroll and books, and the TCR
 * confirmation the FTB gives it.
 *
 * Four inputs:
 * 1. The business that earns the credit (Part I items A to E, Part II lines 2
 *    and 3). It names its FTB 4197 cannabis activity fact
 *    (caTaxExpenditure.ts), which names the Schedule C business or the
 *    Schedule F farm that deducts the expenditures.
 * 2. One fact per row of Worksheet I: one full-time employee for one time
 *    period at one compensation rate (::instructions-for-worksheet-i-qualified-employment-compensation-expenditures::b01).
 *    Only full-time employees go on the worksheet: paid for at least an
 *    average of 35 hours a week, or salaried for full-time work
 *    (::wages-and-benefits-for-the-full-time-employees-of-the-business::b01).
 * 3. One fact per Schedule K-1 (100S, 541, 565 or 568) that passes the credit
 *    through, with the items of the statement attached to it (::a-purpose::b02).
 * 4. Last year's carryover of the business's own credit (line 8).
 */

type FactRow = { key: string; value: unknown; category: string };

/* Item B: "Type-10 (retailer)" or "Type-12 (micro-business)" (the form). */
export type CaHighRoadCannabisLicenseType = "type_10_retailer" | "type_12_microbusiness";

export const CA_HIGH_ROAD_CANNABIS_LICENSE_TYPES: ReadonlyArray<CaHighRoadCannabisLicenseType> = [
  "type_10_retailer",
  "type_12_microbusiness",
];

/* The business that earns the credit. Amounts in dollars, with cents. */
export interface CaHighRoadCannabisBusinessFactValue {
  /* Item A: the business name as it appears on the license issued by the DCC. */
  licenseName: string;
  /* Item B: the license type used to obtain the TCR. */
  licenseType: CaHighRoadCannabisLicenseType;
  /* Item C: the license number used to obtain the TCR, up to 15 characters (C10-#######-LIC). */
  licenseNumber: string;
  /* Item D: the business obtained a TCR. "If no, you do not qualify for the credit" (the form). */
  obtainedTcr: boolean;
  /* Item E: the TCR confirmation number, eight digits; absent when no TCR was obtained. */
  tcrConfirmationNumber?: string;
  /*
   * The business gives its full-time employees group health insurance and
   * retirement or pension benefits, which a qualified taxpayer must provide
   * (::b-qualified-taxpayer::b01). False: no expenditure is qualified.
   */
  providesHealthAndRetirement: boolean;
  /* The FTB 4197 cannabis activity fact (ca_cannabis_activity.<slug>) of this business. */
  activityKey: string;
  /* Line 2: safety-related equipment, training, and services paid by the employer. */
  safetyExpenditures: number;
  /*
   * Line 2 includes capitalized safety equipment (such as security cameras,
   * alarms, or fire-mitigation hardware depreciated on FTB 3885A). Under R&TC
   * 17053.64(h), the credit on capitalized equipment reduces its California
   * depreciable basis rather than year-1 deductions on Schedule CA line 3 or 6.
   * Absent: expensed in full this year.
   */
  safetyIncludesCapitalized?: boolean;
  /*
   * With safetyIncludesCapitalized: the part of line 2 that is capitalized
   * equipment, in dollars. The credit on it (25% of it, prorated when line 6
   * stops at $250,000) does not reduce this year's deductions; it lowers the
   * equipment's California basis, so that asset's depreciation answer states
   * californiaBasis as its cost less that credit (FTB 3885A).
   */
  capitalizedSafetyExpenditures?: number;
  /* Line 3: workforce development and employee safety training paid by the employer. */
  workforceExpenditures: number;
  /*
   * The business is a single member LLC disregarded for tax purposes. The
   * credit's use is then limited to the tax on its income (::e-limitations::b02),
   * which the engine does not figure. Absent: the taxpayer runs it directly.
   */
  throughDisregardedSmllc?: boolean;
}

/* One row of Worksheet I. Amounts in dollars, with cents, for the period. */
export interface CaHighRoadCannabisCompensationFactValue {
  /* Column (a). */
  employeeName: string;
  /* Column (b): the first and last day of the period, YYYY-MM-DD. */
  periodStart: string;
  periodEnd: string;
  /* Column (c): hours worked in the period; for a salary, the hours expected for it. */
  hours: number;
  /* Column (d): wages, salaries, tips and other compensation subject to California withholding. */
  wages: number;
  /* Column (e): employer-paid group health insurance. */
  healthInsurance?: number;
  /* Column (f): employer-paid childcare benefits. */
  childcare?: number;
  /* Column (g): employer contributions to retirement or pension benefits. */
  retirement?: number;
  /*
   * Salaried employee paid compensation for full-time employment as described
   * in Labor Code § 515 (R&TC 17053.64(b)(1)(B);
   * ::wages-and-benefits-for-the-full-time-employees-of-the-business::b01).
   * When true, the row qualifies as full-time even if hours / period weeks is
   * below 35. Absent: evaluated by the >= 35 hours/week average test.
   */
  salariedFullTime?: boolean;
  /*
   * Wages are subject to California withholding under Division 6 (commencing
   * with Section 13000) of the Unemployment Insurance Code (R&TC 17053.64(b)(1)).
   * False excludes the row. Absent: true (subject to California withholding).
   */
  subjectToCaliforniaWithholding?: boolean;
}

/* One Schedule K-1 that passes the credit through, with its attached statement. */
export interface CaHighRoadCannabisPassThroughFactValue {
  /* The entity's name and identification number, as the K-1 prints them. */
  entityName: string;
  entityId: string;
  /* Item C: the entity's California Cannabis Business License number (the statement). */
  licenseNumber: string;
  /* Item E: the TCR confirmation number the entity obtained (the statement). */
  tcrConfirmationNumber: string;
  /* Line 7: the allocable share of the credit (the statement), with cents; 0 when none this year. */
  credit: number;
  /* Line 8 of this K-1's form: the 2024 FTB 3820 line 11 for this entity; 0 when none. */
  carryover: number;
  /*
   * Whether the owner does not materially participate in the entity's business.
   * Under R&TC 17561(b) and FTB 3801-CR Section C, California passive activity
   * credit limitations apply only to codes 172, 183, 185, and former section
   * 17053.7, so HRCTC (code 246) is not limited by FTB 3801-CR.
   */
  passiveActivity?: boolean;
}

export interface CaHighRoadCannabisFact<V> {
  key: string;
  value: V;
}

export const CA_HIGH_ROAD_CANNABIS_KEYS = {
  /* The business that earns the credit: a CaHighRoadCannabisBusinessFactValue. */
  business: "ca_high_road_cannabis.business",
  /* Line 8 of the business's own form: the 2024 FTB 3820 line 11. A number; 0 when none. */
  carryover: "prior_year.ca_high_road_cannabis_credit_carryover",
} as const;

const BUSINESS_CATEGORY = "self_employment";
const COMPENSATION_PREFIX = "ca_high_road_cannabis_compensation.";
const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_high_road_cannabis_pass_through.";

/* The prefix, then a slug with no dot. */
function hasPrefix(key: string, prefix: string): boolean {
  const slug = key.slice(prefix.length);
  return key.startsWith(prefix) && slug !== "" && !slug.includes(".");
}

export const makeCaHighRoadCannabisCompensationFactKey = (slug: string): string =>
  `${COMPENSATION_PREFIX}${slug}`;
export const makeCaHighRoadCannabisPassThroughFactKey = (slug: string): string =>
  `${PASS_THROUGH_PREFIX}${slug}`;
export const isCaHighRoadCannabisCompensationFactKey = (key: string): boolean =>
  hasPrefix(key, COMPENSATION_PREFIX);
export const isCaHighRoadCannabisPassThroughFactKey = (key: string): boolean =>
  hasPrefix(key, PASS_THROUGH_PREFIX);

function factsOf<V>(
  facts: ReadonlyArray<FactRow>,
  category: string,
  isKey: (key: string) => boolean,
): Array<CaHighRoadCannabisFact<V>> {
  return facts
    .filter((row) => row.category === category && isKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as V }));
}

/* Every Worksheet I row, in the order recorded. */
export const getCaHighRoadCannabisCompensationFacts = (facts: ReadonlyArray<FactRow>) =>
  factsOf<CaHighRoadCannabisCompensationFactValue>(
    facts,
    BUSINESS_CATEGORY,
    isCaHighRoadCannabisCompensationFactKey,
  );

/* Every pass-through credit fact, in the order recorded: the order of the forms. */
export const getCaHighRoadCannabisPassThroughFacts = (facts: ReadonlyArray<FactRow>) =>
  factsOf<CaHighRoadCannabisPassThroughFactValue>(
    facts,
    PASS_THROUGH_CATEGORY,
    isCaHighRoadCannabisPassThroughFactKey,
  );
