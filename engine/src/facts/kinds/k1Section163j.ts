/*
 * The owner's Form 8990 answers about one K-1 that no K-1 box prints: the
 * holding's `section163j` field (k1Holding.ts). Each comes from the entity's
 * statement or from the owner's own records, and each is asked only on a
 * return subject to the limit that reaches its case (federal/8990/ownerItems.ts,
 * federal/8990/basisLimit.ts). Amounts are whole dollars as the statement
 * gives them.
 */

type Record_ = Record<string, unknown>;

export interface K1Section163jAnswers {
  /*
   * The part of the section 743(b) positive adjustments (Schedule K-1 (Form
   * 1065) box 11 code F) that lowers the partner's depreciation, amortization
   * or depletion, as the partnership's statement describes each adjustment.
   * The partner takes the 743(b) items into account in ATI
   * (irs-8990-inst-2025::sec::line-6::b02); this part changes no 2025 ATI,
   * since ATI adds the depreciation back (law audit 8990-F21). 0 when none.
   */
  section743bPositiveDepreciation?: number;
  /* The same for the section 743(b) negative adjustments (box 13 code V): the depreciation, amortization or depletion in them. 0 when none. */
  section743bNegativeDepreciation?: number;
  /*
   * A partnership interest disposed of this year: the part of the gain (a loss
   * negative) that is in adjusted taxable income. All of it when the
   * partnership owns only non-excepted trade or business assets
   * (cfr-26-2025::sec::s1.163(j)-6::e-3), the part 26 CFR 1.163(j)-10(b)(4)(ii)
   * allocates to them otherwise, less the subtraction for the partner's share
   * of the partnership's 2018 to 2021 depreciation, amortization and depletion
   * (cfr-26-2025::sec::s1.163(j)-1::b-1-iv-E-3). The partnership's statement
   * gives the figures (law audit 8990-F5).
   */
  dispositionGainInAti?: number;
  /*
   * A trust's or an estate's K-1: the income received from it that the trust
   * needed to deduct its own business interest expense above its business
   * interest income; the beneficiary's ATI is reduced by it
   * (cfr-26-2025::sec::s1.163(j)-2::f). 0 when the trust had none (law audit 8990-F27).
   */
  trustIncomeForInterest?: number;
  /*
   * Negative section 163(j) expense carried in: this partnership's excess
   * business interest expense of earlier years that section 704(d) still
   * suspended at the start of the year (cfr-26-2025::sec::s1.163(j)-6::h-2;
   * last year's statement to Form 8990). Absent: none.
   */
  negativeExpenseCarriedIn?: number;
}

export const K1_SECTION_163J_FIELDS = [
  "section743bPositiveDepreciation",
  "section743bNegativeDepreciation",
  "trustIncomeForInterest",
  "negativeExpenseCarriedIn",
] as const satisfies ReadonlyArray<keyof K1Section163jAnswers>;

const isRecord = (value: unknown): value is Record_ =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isOptionalSigned = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value));

const KNOWN: ReadonlyArray<string> = [...K1_SECTION_163J_FIELDS, "dispositionGainInAti"];

/* The holding's section163j field: absent, or an object of known amounts. */
export function isK1Section163jAnswers(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return (
    Object.keys(value).every((key) => KNOWN.includes(key)) &&
    K1_SECTION_163J_FIELDS.every((field) => isOptionalAmount(value[field])) &&
    isOptionalSigned(value.dispositionGainInAti)
  );
}
