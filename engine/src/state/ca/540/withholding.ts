/*
 * Form 540 line 71: "Enter the total California income tax withheld from the
 * following federal forms and from any other federal Form 1099's that show
 * California income tax withheld" and "Do not include city, local, or county
 * tax withheld, tax withheld by other states"
 * (ca-540-inst-2025::sec::line-71-california-income-tax-withheld::b01).
 * The state taxes of the one list of tax withheld (federal/schedule-a/stateIncomeTax.ts)
 * whose state box names California, or is blank: W-2 box 17, W-2G box 15,
 * 1099-G box 11, 1099-DIV box 16, 1099-INT box 17, 1099-K box 8, 1099-MISC
 * box 16, 1099-NEC box 5 and 1099-R box 14. The engine has no Form 1099-OID
 * (its box 14), so none is read.
 */

import { taxWithheld, type TaxWithheld } from "../../../federal/schedule-a/stateIncomeTax.js";
import { sum, sumOrBlank } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

const CALIFORNIA = "CA";

/* A state box ("CA", "CA/123456789") that names California, or no state box at all. */
const californiaOrUnstated = (state: unknown) =>
  typeof state !== "string" ||
  state.trim() === "" ||
  state.trim().toUpperCase().startsWith(CALIFORNIA);

/* California's state tax on the W-2s, or on the other forms; each amount as printed. */
function californiaAmounts(inputs: ResolverInputs, form: TaxWithheld["form"]): unknown[] {
  return taxWithheld(inputs)
    .filter((withheld) => withheld.form === form && withheld.level === "state")
    .filter((withheld) => californiaOrUnstated(withheld.where))
    .map((withheld) => withheld.amount);
}

/* The California tax withheld on the W-2s (box 17 with box 15 California or blank); 0 with none. */
export const californiaW2Withholding = (inputs: ResolverInputs): number =>
  sum(...californiaAmounts(inputs, "W-2"));

/* The California tax withheld on the other forms; undefined when none shows any. */
export const californiaWithholdingOtherForms = (inputs: ResolverInputs): number | undefined =>
  sumOrBlank(...californiaAmounts(inputs, "other"));
