/*
 * Schedule C line 6 amounts from another form that the engine cannot add: a
 * fuel tax credit that an accrual-method business claims on this year's Form
 * 4136 (federal/4136/receivers.ts), and a Form 8864 line 9 the engine cannot
 * figure (federal/8864/receivers.ts). Line 7 is "Add lines 5 and 6"
 * (irs-1040sc-face-2025::sec::face-part-i::b01), so line 7 and every line
 * after it carry the gap: businessesOnReturn marks the business with
 * otherIncomeGap, and Schedule C line 29 (lines.ts) waits on it for the
 * forms that read the profit (Schedule 1 line 3, Schedule SE line 2).
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { getFuelTaxActivityFacts } from "../../facts/kinds/fuelTaxCredit.js";
import { agriBiodieselFigures } from "../8864/figures.js";

type FactRow = { key: string; value: unknown; category: string };

export const ACCRUAL_FUEL_CREDIT_GAP =
  "This business uses the accrual method and claims the fuel tax credit on this year's Form 4136: the credit is income of the year the fuel was used (irs-pub-225-2025::sec::including-the-credit-or::b02), and the engine does not add it to line 6, so line 7 (lines 5 and 6) and the lines after it are not known.";

export const BIODIESEL_INCOME_GAP =
  "Form 8864 line 9, this business's agri-biodiesel credit, is other income on line 6 (irs-1040sc-inst-2025::sec::line-6::b01), and the engine cannot figure line 9 (see Form 8864), so line 7 (lines 5 and 6) and the lines after it are not known.";

/* The business keys a Form 4136 claim of more than 0 gallons names. */
function fuelCreditBusinessKeys(facts: ReadonlyArray<FactRow>): Set<string> {
  const claiming = getFuelTaxActivityFacts(facts).filter(
    (activity) =>
      activity.value.kind === "business" &&
      (activity.value.claims ?? []).some((claim) => claim.gallons > 0),
  );
  return new Set(claiming.flatMap((activity) => activity.value.businessKey ?? []));
}

/* Each business with its line 6 gap marked; unchanged when it has none. */
export function withOtherIncomeGap<T extends { key: string; value: BusinessFactValue }>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const fuel = fuelCreditBusinessKeys(facts);
  const biodiesel = new Set(agriBiodieselFigures(facts, joint).gapBusinessKeys);
  if (fuel.size === 0 && biodiesel.size === 0) return businesses;
  return businesses.map((business) => {
    const accrualFuel = fuel.has(business.key) && business.value.accountingMethod === "accrual";
    const gap = accrualFuel
      ? ACCRUAL_FUEL_CREDIT_GAP
      : biodiesel.has(business.key)
        ? BIODIESEL_INCOME_GAP
        : undefined;
    return gap ? { ...business, value: { ...business.value, otherIncomeGap: gap } } : business;
  });
}
