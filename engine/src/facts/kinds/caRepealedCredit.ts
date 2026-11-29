/*
 * FTB 3540, Credit Carryover and Recapture Summary. Part I carries over a
 * California credit that was repealed and has no form of its own: "You may
 * claim these credits only if carryovers are available from a prior year"
 * (ca-3540-inst-2025::sec::part-i-credit-carryover::b01). Part II recaptures
 * two of them, the farmworker housing credit (code 207) and the environmental
 * tax credit (code 218) (ca-3540-inst-2025::sec::b-credit-recapture-definition::b01,
 * ::credit-218-2::b01).
 *
 * No document prints these amounts. Column (c) "is on the prior year credit
 * form or statement that you attached to your previous year's tax return",
 * or on last year's Schedule P column (d) (ca-3540-inst-2025::sec::column-a::b01):
 * the taxpayer states it from last year's return. The recapture inputs come
 * from the taxpayer's own records of the credit and of the property.
 *
 * Two kinds of fact:
 * - one carryover for each credit code (ca_repealed_credit.carryover.<code>),
 *   a number: the carryover available from prior years, 0 when none;
 * - one recapture fact for each Part II line (CA_CREDIT_RECAPTURE_KEYS).
 */

type FactRow = { key: string; value: unknown; category: string };

const CARRYOVER_PREFIX = "ca_repealed_credit.carryover.";
const CARRYOVER_PARTS = 3;

/* The fact key of one repealed credit's carryover, by its three-digit code. */
export function makeCaRepealedCreditCarryoverFactKey(code: string): string {
  return `${CARRYOVER_PREFIX}${code}`;
}

/* The code a carryover fact key names, or undefined for another key. */
export function caRepealedCreditCodeOf(key: string): string | undefined {
  const parts = key.split(".");
  if (parts.length !== CARRYOVER_PARTS) return undefined;
  if (`${parts[0]}.${parts[1]}.` !== CARRYOVER_PREFIX || parts[2] === "") return undefined;
  return parts[2];
}

export function isCaRepealedCreditCarryoverFactKey(key: string): boolean {
  return caRepealedCreditCodeOf(key) !== undefined;
}

export interface CaRepealedCreditCarryoverFact {
  key: string;
  code: string;
  /* Column (c): a number when stated. */
  value: unknown;
}

/* Every carryover fact, in the order recorded. */
export function getCaRepealedCreditCarryoverFacts(
  facts: ReadonlyArray<FactRow>,
): CaRepealedCreditCarryoverFact[] {
  return facts.flatMap((row) => {
    const code = caRepealedCreditCodeOf(row.key);
    return code === undefined ? [] : [{ key: row.key, code, value: row.value }];
  });
}

/*
 * Part II line 2a, code 207: the farmworker housing credit "allocated under
 * the former FWHC provision prior to January 1, 2009", when "the property is
 * disposed of or stops operating ... within 360 months after completion"
 * (ca-3540-inst-2025::sec::b-credit-recapture-definition::b01). Recorded only
 * for the year that happens.
 */
export interface CaFarmworkerHousingRecaptureFactValue {
  /* Column (a): the credit claimed for all years, whole dollars. */
  totalCreditClaimed: number;
  /* The months the facility operated after completion, for column (b): "360 months less number of months facility operated ÷ 360 months" (the form). */
  monthsOperated: number;
}

/*
 * Part II line 2b, code 218: the facility that produced ultra low sulfur
 * diesel fuel "is sold, transferred, or otherwise disposed of within five
 * years of the taxable year during which the credit was first claimed"
 * (ca-3540-inst-2025::sec::credit-218-2::b01). Recorded only for that year.
 */
export interface CaEnvironmentalCreditRecaptureFactValue {
  /* Column (a): the credit claimed for all years, whole dollars. */
  totalCreditClaimed: number;
  /* "The numerator is the remaining term of five years" (::credit-218-2::b01): the years left, 0 to 5. */
  yearsRemaining: number;
}

export const CA_CREDIT_RECAPTURE_KEYS = {
  /* Line 2a: a CaFarmworkerHousingRecaptureFactValue. */
  farmworkerHousing: "ca_credit_recapture.farmworker_housing",
  /* Line 2b: a CaEnvironmentalCreditRecaptureFactValue. */
  environmental: "ca_credit_recapture.environmental",
} as const;
