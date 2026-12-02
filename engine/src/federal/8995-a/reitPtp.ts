/* Form 8995-A Part IV, the REIT/PTP lines 29, 30 and 40, and the name above Part I: pure arithmetic. */

import { atLeast, roundDollars, sum } from "../../money.js";

/*
 * Line 29, "Qualified REIT dividends and PTP (loss) carryforward from prior years"
 * (irs-8995a-face-2025::sec::face-part-iv::b01). The form prints the box in
 * parentheses, so the line holds the carried loss as a positive amount. Blank
 * with no carryforward.
 */
export function line29Carryforward(stated: number | undefined): number | undefined {
  return stated !== undefined && stated > 0 ? roundDollars(stated) : undefined;
}

/*
 * Line 30: "Combine lines 28 and 29. If less than zero, enter -0-"
 * (irs-8995a-face-2025::sec::face-part-iv::b01). Line 28 is signed, "If the net
 * amount is a loss, enter as a negative number" (irs-8995a-inst-2025::sec::line-28::b01);
 * line 29 is a loss printed in parentheses, so it is subtracted.
 */
export function line30Combined(line28: number | undefined, line29: number | undefined): number {
  return atLeast(0, sum(line28) - sum(line29));
}

/*
 * Line 40: "Combine lines 28 and 29. If zero or greater, enter -0-"
 * (irs-8995a-face-2025::sec::face-part-iv::b02), the loss that "must be carried
 * forward to next year" (irs-8995a-inst-2025::sec::line-40::b01). Printed in
 * parentheses: the loss as a positive amount. Blank when neither line holds an
 * amount (the printed-zero rule of money.ts).
 */
export function line40CarriedForward(
  line28: number | undefined,
  line29: number | undefined,
): number | undefined {
  if (line28 === undefined && line29 === undefined) return undefined;
  return atLeast(0, sum(line29) - sum(line28));
}

export interface ReturnNames {
  filingStatus?: string;
  taxpayerFirstName?: string;
  taxpayerLastName?: string;
  spouseFirstName?: string;
  spouseLastName?: string;
}

/*
 * "Name(s) shown on return" (irs-8995a-face-2025::sec::face-header::b01): the
 * taxpayer's name, and on a joint return the spouse's too, as Form 8995 prints it.
 * Blank while the taxpayer's first or last name is missing.
 */
export function namesShownOnReturn(names: ReturnNames): string | undefined {
  if (!names.taxpayerFirstName || !names.taxpayerLastName) return undefined;
  const taxpayer = `${names.taxpayerFirstName} ${names.taxpayerLastName}`;
  const joint = names.filingStatus === "married_filing_jointly";
  return joint && names.spouseFirstName && names.spouseLastName
    ? `${taxpayer} and ${names.spouseFirstName} ${names.spouseLastName}`
    : taxpayer;
}
