/*
 * The educator expenses on the Line 9 Worksheet (line 4 adds Schedule 1 line
 * 11). "For purposes of figuring the amount to put on Form 8815, line 9, do
 * not reduce your educator expenses, if any, by the amount on Form 8815, line
 * 14" (irs-8815-form-2025::sec::step-action::b02), as modified AGI is figured
 * without this exclusion (usc-26-2025::sec::s135::c-4). The stated educator
 * expense is after that reduction (facts/kinds/educatorExpenses.ts), so line 9
 * takes Schedule 1 line 11's rule over the amounts stated before it.
 */

import {
  EDUCATOR_EXPENSE_KEYS,
  EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { filingStatusOf, num, type ResolverInputs } from "../../resolverInputs.js";
import { educatorExpenseDeduction } from "../schedule-1/adjustments.js";

export interface Line9Educator {
  /* Schedule 1 line 11 figured from the expenses before this exclusion; undefined while an answer is missing. */
  amount?: number;
  /* The answers line 9 waits for. */
  missing: string[];
}

type Owner = keyof typeof EDUCATOR_EXPENSE_KEYS;

/* Undefined when no educator expense is stated: line 9 reads Schedule 1 line 11 as it is. */
export function line9Educator(inputs: ResolverInputs): Line9Educator | undefined {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const owners: Owner[] = joint ? ["taxpayer", "spouse"] : ["taxpayer"];
  const stated = owners.filter((owner) => num(inputs, EDUCATOR_EXPENSE_KEYS[owner]) !== undefined);
  if (stated.length === 0) return undefined;
  const missing = stated
    .map((owner) => EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS[owner])
    .filter((key) => num(inputs, key) === undefined);
  if (missing.length > 0) return { missing };
  const factByKey = new Map(inputs.factByKey);
  for (const owner of stated) {
    factByKey.set(
      EDUCATOR_EXPENSE_KEYS[owner],
      num(inputs, EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS[owner]),
    );
  }
  const amount = roundDollars(educatorExpenseDeduction({ ...inputs, factByKey }, joint));
  return { amount, missing: [] };
}
