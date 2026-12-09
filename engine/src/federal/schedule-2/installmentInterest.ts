/*
 * Lines 14 and 15 are stated answers (resolveInfo.ts). An installment sale
 * fact (Form 6252) says when each can owe an amount, so the answer is asked then
 * and Schedule 2 files while it waits (law audit schedule-2-F2).
 */

import {
  ADDITIONAL_TAX_KEYS,
  readInstallmentSaleFacts,
  type InstallmentSaleFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";

/* "but only if the sales price of such property exceeds $150,000" (usc-26-2025::sec::s453a::b-1). */
const SALES_PRICE_FLOOR = 150_000;
/* "the face amount of all such obligations ... exceeds $5,000,000" (usc-26-2025::sec::s453a::b-2). */
const FACE_AMOUNT_FLOOR = 5_000_000;

/* Form 6252 line 1 codes (facts/kinds/installmentSale.ts). */
const TIMESHARE_OR_RESIDENTIAL_LOT = 1;
const PERSONAL_USE = 2;
const FARM = 3;

/*
 * Line 14: "the tax imposed ... for any taxable year for which payment is
 * received on such obligation shall be increased by the amount of interest"
 * (usc-26-2025::sec::s453::l-3-A): a code 1 sale with a payment this year. Only
 * a dealer who elected under section 453(l)(2)(B) owes it; anyone else answers 0.
 */
const mayOweLotInterest = (sale: InstallmentSaleFactValue): boolean =>
  sale.propertyCode === TIMESHARE_OR_RESIDENTIAL_LOT && sale.paymentsThisYear > 0;

/*
 * Line 15: a sale over $150,000 that is not personal use or farm property
 * (usc-26-2025::sec::s453a::b-3), when the year's such sales together could
 * leave more than $5,000,000 of obligations at the close of the year of sale
 * (::b-2). The face amount of an obligation is at most its selling price, so a
 * year whose selling prices total $5,000,000 or less owes nothing.
 */
const coveredBy453A = (sale: InstallmentSaleFactValue): boolean =>
  sale.propertyCode !== PERSONAL_USE &&
  sale.propertyCode !== FARM &&
  (sale.sellingPrice ?? 0) > SALES_PRICE_FLOOR;

const yearOf = (sale: InstallmentSaleFactValue): string => sale.dateSold.slice(0, 4);

function mayOweDeferredTaxInterest(sales: readonly InstallmentSaleFactValue[]): boolean {
  const covered = sales.filter(coveredBy453A);
  const years = [...new Set(covered.map(yearOf))];
  return years.some(
    (year) =>
      sum(...covered.filter((sale) => yearOf(sale) === year).map((sale) => sale.sellingPrice)) >
      FACE_AMOUNT_FLOOR,
  );
}

/* The line 14 and 15 answers an installment sale calls for; 0 or an empty list answers "none". */
export function installmentInterestAsks(inputs: ResolverInputs): Record<string, unknown> {
  const sales = readInstallmentSaleFacts(inputs.facts).sales.map((sale) => sale.value);
  const stated = (key: string) => inputs.factByKey.get(key);
  return {
    ...(sales.some(mayOweLotInterest)
      ? {
          [ADDITIONAL_TAX_KEYS.residentialLotInterest]: stated(
            ADDITIONAL_TAX_KEYS.residentialLotInterest,
          ),
        }
      : {}),
    ...(mayOweDeferredTaxInterest(sales)
      ? {
          [ADDITIONAL_TAX_KEYS.deferredTaxObligations]: stated(
            ADDITIONAL_TAX_KEYS.deferredTaxObligations,
          ),
        }
      : {}),
  };
}
