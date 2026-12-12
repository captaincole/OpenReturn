/*
 * A qualified small employer health reimbursement arrangement (QSEHRA), the
 * answer PREMIUM_TAX_CREDIT_KEYS.qsehra: one entry for each month of 2025 the
 * employer provided it. The W-2 reports only the year's permitted benefit (box
 * 12 code FF); the months, the self-only amounts of the employer's written
 * notice and the self-only second lowest cost silver plan premium are the
 * taxpayer's (irs-pub-974-2025::sec::qualified-small-employer-health::b03, b04).
 */

export interface QsehraMonth {
  /* The month, 1 (January) to 12. */
  month: number;
  /*
   * The month's permitted benefit, self-only or family as provided: box 12 code
   * FF divided by the months provided, or the written notice's amount for the
   * month when it changed during the year (Worksheet Q column B,
   * irs-pub-974-2025::sec::instructions-for-worksheet-q-part-iii::b01, b02).
   */
  permittedBenefit: number;
  /*
   * The self-only permitted benefit of the written notice for the month: the
   * notice's self-only amount for the months provided, divided by those months
   * (Worksheet N lines 6 and 7, qualified-small-employer-health::b06, b11).
   */
  selfOnlyPermittedBenefit: number;
  /*
   * The monthly premium for self-only coverage under the second lowest cost
   * silver plan where the taxpayer enrolled (Worksheet N line 5,
   * qualified-small-employer-health::b06, b07).
   */
  selfOnlySlcspPremium: number;
}

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isMonthNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 12;

function isQsehraMonth(value: unknown): value is QsehraMonth {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    isMonthNumber(entry.month) &&
    isAmount(entry.permittedBenefit) &&
    isAmount(entry.selfOnlyPermittedBenefit) &&
    isAmount(entry.selfOnlySlcspPremium)
  );
}

/* The stated months, or undefined when the answer is missing or malformed (a month twice is malformed). */
export function readQsehraMonths(raw: unknown): QsehraMonth[] | undefined {
  if (!Array.isArray(raw) || !raw.every(isQsehraMonth)) return undefined;
  const months = raw.map((entry) => entry.month);
  return new Set(months).size === months.length ? raw : undefined;
}
