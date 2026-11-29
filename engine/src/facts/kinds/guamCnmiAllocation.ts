/*
 * Form 5074: the part of a U.S. return's income, adjustments and payments that
 * comes from Guam or the Commonwealth of the Northern Mariana Islands (CNMI).
 * "The United States and Guam or the CNMI use Form 5074 to figure the
 * individual income tax that is due to Guam or the CNMI"
 * (irs-5074-form-2025::sec::future-developments::b01). One fact for the
 * return: column A is Guam, column B is the CNMI. The taxpayer states each
 * answer; no one document holds them.
 *
 * The amounts are the parts of amounts already on Form 1040 and its schedules
 * (the W-2, 1099 and business facts put them there): this fact adds no income,
 * deduction or payment to the return. The source rules are in
 * part-i-income-from-guam-or-the-cnmi::b01 to ::b04 (wages where the work was
 * done, interest where the payer is, dividends where the corporation was
 * organized). The return's own totals (Schedule SE, the IRA deduction) come
 * from its lines, so they are never stated here.
 *
 * Amounts are in U.S. dollars, the currency of Guam and the CNMI.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * A net amount (a loss is below 0) and its gross income, for the $5,000 test
 * of who files: "At least $5,000 of the gross income on your return is from
 * either Guam or CNMI sources" (future-developments::b01). Gross income of a
 * business is its receipts before expenses; of a sale, the gain before any
 * loss; of a rental, the rents. Absent: the amount when above 0.
 */
export interface TerritoryNetIncome {
  amount: number;
  grossIncome?: number;
}

/* One kind of other income (line 15, "List type and amount"). */
export interface TerritoryListedAmount {
  description: string;
  amount: number;
}

/* One territory's column. Each amount is optional: absent means none. */
export interface TerritorySourceAmounts {
  /* Part I (irs-5074-form-2025::sec::face-part-i::b01), lines 1 to 15. */
  wages?: number;
  interest?: number;
  dividends?: number;
  /* Line 4: refunds of the territory's own (nonmirror code) income taxes only (part-i::b03). */
  taxableRefunds?: number;
  /* Line 5: alimony from a person who is a bona fide resident of the territory. */
  alimonyReceived?: number;
  business?: TerritoryNetIncome;
  capitalGain?: TerritoryNetIncome;
  otherGains?: TerritoryNetIncome;
  iraDistributions?: number;
  pensionsAndAnnuities?: number;
  /* Line 11: rental real estate, royalties, partnerships, S corporations, trusts. */
  rentalAndPassThrough?: TerritoryNetIncome;
  farm?: TerritoryNetIncome;
  unemployment?: number;
  /* Line 14: the taxable part only. */
  socialSecurity?: number;
  otherIncome?: TerritoryListedAmount[];
  /*
   * Lines 21 to 23: the self-employment income from this territory's
   * sources. "(1) dividing your Guam or CNMI source self-employment income by
   * your total (worldwide) self-employment income" (lines-21-through-23::b01).
   * Required when line 6 or line 12 holds an amount.
   */
  selfEmploymentIncome?: number;
  /*
   * Part II amounts attributable to this territory's income, stated: lines
   * 17, 18, 19, 20, 24 and 26. Line 24 is the penalty charged by a bank or a
   * branch of a U.S. bank in the territory (line-24::b01, Form 1099-INT box 2).
   */
  educatorExpenses?: number;
  reservistAndArtistExpenses?: number;
  hsaDeduction?: number;
  armedForcesMovingExpenses?: number;
  earlyWithdrawalPenalty?: number;
  studentLoanInterest?: number;
  /*
   * Line 29: the deductions on Schedule 1's "Total other adjustments" line
   * that are attributable to this territory's income, each with its name
   * (line-29::b01). The Archer MSA share is figured, not stated.
   */
  otherAdjustments?: TerritoryListedAmount[];
  /* Part III (face-part-iii::b01), lines 31 to 34: income tax paid to the territory. */
  estimatedTaxPayments?: number;
  civilianGovernmentWithholding?: number;
  armedForcesWithholding?: number;
  otherWithholding?: number;
}

export interface GuamCnmiAllocationFactValue {
  /* "If you were a U.S. citizen or resident alien" (future-developments::b01). */
  usCitizenOrResident: boolean;
  /*
   * A bona fide resident of Guam or the CNMI for the entire tax year. On a
   * joint return, the answer of the spouse with the higher AGI: "File Form
   * 5074 only if the spouse with the higher AGI is not a bona fide resident of
   * Guam or the CNMI for the entire tax year" (future-developments::b01).
   */
  bonaFideResidentAllYear: boolean;
  guam?: TerritorySourceAmounts;
  cnmi?: TerritorySourceAmounts;
}

export type GuamCnmiTerritory = "guam" | "cnmi";

export const GUAM_CNMI_TERRITORIES: readonly GuamCnmiTerritory[] = ["guam", "cnmi"];

const GUAM_CNMI_CATEGORY = "foreign";
export const GUAM_CNMI_ALLOCATION_KEY = "guam_cnmi_allocation";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/* The two answers every Form 5074 needs before it decides who files. */
function hasResidenceAnswers(value: Record<string, unknown>): boolean {
  return (
    typeof value.usCitizenOrResident === "boolean" &&
    typeof value.bonaFideResidentAllYear === "boolean"
  );
}

/*
 * The return's fact. `incomplete` is true when the fact is there but lacks
 * the residence answers: the form then lists it again.
 */
export function getGuamCnmiAllocationFact(facts: ReadonlyArray<FactRow>): {
  value?: GuamCnmiAllocationFactValue;
  incomplete: boolean;
} {
  const row = facts.find(
    (fact) => fact.category === GUAM_CNMI_CATEGORY && fact.key === GUAM_CNMI_ALLOCATION_KEY,
  );
  if (row === undefined) return { incomplete: false };
  if (!isRecord(row.value) || !hasResidenceAnswers(row.value)) return { incomplete: true };
  return { value: row.value as unknown as GuamCnmiAllocationFactValue, incomplete: false };
}
