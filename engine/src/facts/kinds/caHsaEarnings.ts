/*
 * The year's earnings inside a person's HSA, for the California return.
 * Federal law leaves them out of income; California does not: "Federal law
 * allows taxpayers to exclude from gross income the interest and dividends
 * earned on HSAs. California law does not conform. Therefore, all interest
 * earned and any taxable dividends earned on HSAs are taxable in the year
 * earned" (ftb-pub-1001-2025::sec::health-savings-account-hsa::b01). The
 * interest goes on Schedule CA line 2 column C and the dividends on line 3
 * column C (the same block; decision schedule-ca-5).
 *
 * One fact per person who has an HSA on the return (Form 8889's holders): the
 * taxpayer's, and the spouse's own HSA on a joint return. The value is
 * { interest, dividends } in dollars for 2025, each 0 or more; { interest: 0,
 * dividends: 0 } is an answer (a cash HSA that earned nothing). No federal
 * document reports them: the HSA's year-end statement does. Category
 * state_local_tax; the engine reads the key alone.
 *
 * Once this answer is stated, the generic Schedule CA additions of lines 2b
 * and 3b (caScheduleCaAdjustments.ts) must not include the HSA earnings, or
 * they count twice.
 */

export type CaHsaEarningsPerson = "taxpayer" | "spouse";

export const CA_HSA_EARNINGS_KEYS = {
  taxpayer: "ca_540.schedule_ca.hsa_earnings",
  spouse: "ca_540.schedule_ca.spouse_hsa_earnings",
} as const;

export interface CaHsaEarningsFactValue {
  /* Interest the HSA earned in 2025: Schedule CA line 2 column C. */
  interest: number;
  /* Taxable dividends the HSA earned in 2025: Schedule CA line 3 column C. */
  dividends: number;
}

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/* A stated value of the fact; undefined when it is not two amounts of 0 or more. */
export function readCaHsaEarnings(value: unknown): CaHsaEarningsFactValue | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { interest, dividends } = value as Record<string, unknown>;
  return isAmount(interest) && isAmount(dividends) ? { interest, dividends } : undefined;
}
