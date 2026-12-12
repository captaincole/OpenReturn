/*
 * One property's gain or loss on Form 4797, from the sale facts alone: column
 * (g) of line 2 or 10, or line 24 of Part III, which is the same amount (gross
 * sales price plus depreciation less cost and expense of sale). Form 4797 is
 * figured after Schedule C, so a form that needs a sale's amount before then
 * (the home office's gross income limit, Schedule C line 30) reads it here,
 * as Form 4797 does.
 */

import {
  readBusinessPropertySaleFacts,
  type BusinessPropertySaleFact,
} from "../../facts/kinds/businessPropertySale.js";
import { getForm1099SFacts, type Form1099SFactValue } from "../../facts/kinds/form1099S.js";
import { saleGap, saleRow } from "./properties.js";

type FactRow = { key: string; value: unknown; category: string };

/* The Form 1099-S keys that more than one sale names (a building and its land in one closing). */
export function sharedForms(sales: BusinessPropertySaleFact[]): Set<string> {
  const keys = sales.flatMap((sale) => sale.value.form1099SKey ?? []);
  return new Set(keys.filter((key, index) => keys.indexOf(key) !== index));
}

/*
 * The gross sales price: the stated one, else box 2 of the Form 1099-S the sale
 * names. A form that more than one sale names gives no sale its box 2: the amount
 * realized is split between the properties by fair market value
 * (irs-4797-inst-2025::sec::depreciable-property-and-other-property::b01), so each
 * sale states its own price.
 */
export function priceOf(
  sale: BusinessPropertySaleFact,
  forms: Map<string, Form1099SFactValue>,
  shared: Set<string>,
) {
  if (sale.value.grossSalesPrice !== undefined) return sale.value.grossSalesPrice;
  const key = sale.value.form1099SKey ?? "";
  return shared.has(key) ? undefined : forms.get(key)?.box2;
}

/* A sale's gain (above 0) or loss (below 0), or the reason Form 4797 cannot figure it. */
export type SaleAmount = { gainOrLoss: number } | { gap: string };

/* Each sale fact on the return with its amount, by key. */
export function saleAmounts(facts: ReadonlyArray<FactRow>): Map<string, SaleAmount> {
  const { sales } = readBusinessPropertySaleFacts(facts);
  const forms = getForm1099SFacts(facts);
  const shared = sharedForms(sales);
  return new Map(
    sales.map((sale) => {
      const price = priceOf(sale, forms, shared);
      const gap = saleGap(sale.value, price);
      const amount: SaleAmount =
        gap !== undefined || price === undefined
          ? { gap: gap ?? `${sale.value.description}: no gross sales price.` }
          : { gainOrLoss: saleRow(sale.value, sale.value.description, price).gainOrLoss };
      return [sale.key, amount];
    }),
  );
}
