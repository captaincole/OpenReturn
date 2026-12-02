/*
 * Form 1040 line 4b with a qualified HSA funding distribution (Form 8889
 * line 10). "If the total amount distributed is an HFD and you elect to
 * exclude it from income, enter -0- on line 4b. If only part of the
 * distribution is an HFD ... enter the part that isn't an HFD on line 4b ...
 * Check box 3 on line 4c and enter "HFD" in the entry space next to box 3"
 * (irs-1040-inst-2025::sec::attach-form-s-1099-r-to::b04). The engine does not
 * take the HFD off the 1099-R amounts yet (QUESTIONS.md, "Pattern change"),
 * so line 4b is a gap rather than a total that taxes it twice.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { Form8889FilingInfo } from "./filingInfo.js";

const HFD_NOT_EXCLUDED = unsupported(
  'A qualified HSA funding distribution (Form 8889 line 10) is left out of line 4b and named "HFD" at line 4c box 3 (irs-1040-inst-2025::sec::attach-form-s-1099-r-to::b04); the engine does not take it off the 1099-R amounts.',
);

/* Whether a Form 8889 of the return has an amount on line 10. */
export function hasFundingDistribution(info: Pick<Form8889FilingInfo, "hsaHolders">): boolean {
  return (info.hsaHolders ?? []).some((holder) => (holder.fundingDistribution ?? 0) > 0);
}

/* Line 4b as the 1099-Rs give it, or a gap when an IRA paid an HFD; blank stays blank. */
export function line4bWithFundingDistribution<T extends number | Unsupported | undefined>(
  rows: T,
  info: Pick<Form8889FilingInfo, "hsaHolders">,
): T | Unsupported {
  if (rows === undefined) return rows;
  return hasFundingDistribution(info) ? HFD_NOT_EXCLUDED : rows;
}
