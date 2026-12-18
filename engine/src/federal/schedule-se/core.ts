/*
 * Pure core arithmetic for Schedule SE (Form 1040), IRC §§ 1401–1402 and § 164(f):
 * net earnings from self-employment (line 4a), remaining social security wage base
 * (line 9), OASDI tax (line 10, 12.4%), Medicare tax (line 11, 2.9%), total SE tax
 * (line 12), and the one-half SE tax deduction (line 13).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.A.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";

/* Line 4c: under $400 there is no self-employment tax (irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01). */
export const MIN_NET_EARNINGS = 400;

/* Line 7 (printed): the 2025 social security wage base. */
export const SOCIAL_SECURITY_WAGE_BASE = 176100;

export interface RegularSeTax {
  line4a: number;
  line9: number;
  line10: number;
  line11: number;
  line12: number;
  line13: number;
}

/* Line 4a: line 3 times 92.35% (9235/10000) when line 3 is more than zero; otherwise line 3. */
//@ pure
export function netEarnings(line3: number): number {
  return line3 > 0 ? roundRatio(9235 * line3, 10000) : line3;
}

/* Line 9: unused portion of the $176,100 social security wage base after covered wages. */
//@ pure
export function remainingWageBase(wages: number): number {
  return atLeast(0, SOCIAL_SECURITY_WAGE_BASE - wages);
}

/* Line 10: 12.4% (124/1000) of the smaller of line 6 and line 9. */
//@ pure
export function socialSecurityTax(line6: number, line9: number): number {
  return roundRatio(124 * atMost(line9, line6), 1000);
}

/* Line 11: 2.9% (29/1000) of line 6. */
//@ pure
export function medicareTax(line6: number): number {
  return roundRatio(29 * line6, 1000);
}

/* Line 13: 50% (1/2) of line 12. */
//@ pure
export function deductibleHalf(line12: number): number {
  return roundRatio(line12, 2);
}

/* Regular Schedule SE (no church employee income, no Part II optional methods). */
//@ pure
export function regularSeTax(line3: number, wages: number): RegularSeTax {
  const line4a = netEarnings(line3);
  if (line4a < MIN_NET_EARNINGS) {
    return { line4a, line9: 0, line10: 0, line11: 0, line12: 0, line13: 0 };
  }
  const line9 = remainingWageBase(wages);
  const line10 = line9 > 0 ? socialSecurityTax(line4a, line9) : 0;
  const line11 = medicareTax(line4a);
  const line12 = line10 + line11;
  const line13 = deductibleHalf(line12);
  return { line4a, line9, line10, line11, line12, line13 };
}
