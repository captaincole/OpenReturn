/*
 * Sales that a document other than Form 1099-B or 1099-DA reports.
 *
 * Form 1099-DIV boxes 3, 9 and 10: rows per block of stock
 * (distributionSales.ts). Form 1099-R box 3 of a charitable gift annuity: one
 * row (giftAnnuitySales.ts).
 *
 * Form 1099-S: a sale of a main home or other real estate it reports goes on
 * Form 8949 (irs-1040sd-inst-2025::sec::sale-of-your-home::b01,
 * capital-assets-held-for::b02), from the sale fact that names it
 * (8949/realEstateSale.ts). A Form 1099-S that no fact names waits for one.
 */

import { getForm1099SFacts } from "../../facts/index.js";
import { distributionSales, mergeDocumentSales, type DocumentSales } from "./distributionSales.js";
import { giftAnnuityFormKeys, giftAnnuityGap, giftAnnuitySales } from "./giftAnnuitySales.js";

type FactRow = { key: string; value: unknown; category: string };

/* What Schedule D reads: the answers it waits for and the Forms 1099-S no sale reports. */
export interface SaleDocuments {
  /* The answers to ask, and the Forms 1099-DIV that wait for them. */
  waitingFor: string[];
  waitingForms: string[];
  unreportedForms1099S: string[];
  /* The Forms 1099-R of a charitable gift annuity with box 3 (giftAnnuitySales.ts). */
  giftAnnuityForms: string[];
}

/* Every Form 8949 row that a document other than Form 1099-B or 1099-DA gives (resolverInputs.ts). */
export function documentSales(facts: ReadonlyArray<FactRow>): DocumentSales {
  return mergeDocumentSales([distributionSales(facts), giftAnnuitySales(facts)]);
}

/* A fact names a Form 1099-S by its form1099SKey field (businessPropertySale.ts and others). */
function namesForm(row: FactRow, formKey: string): boolean {
  const value = row.value as { form1099SKey?: unknown } | null;
  return typeof value === "object" && value?.form1099SKey === formKey;
}

export function saleDocuments(facts: ReadonlyArray<FactRow>): SaleDocuments {
  const forms = [...getForm1099SFacts(facts).keys()];
  const { waitingFor, waitingForms } = distributionSales(facts);
  return {
    waitingFor,
    waitingForms,
    unreportedForms1099S: forms.filter((formKey) => !facts.some((row) => namesForm(row, formKey))),
    giftAnnuityForms: giftAnnuityFormKeys(facts),
  };
}

/*
 * Lines 7, 15 and 16 while a document's sale is not on Form 8949: a gap for a
 * Form 1099-S, blank while a liquidation answer is missing (it is asked).
 * Undefined when nothing holds them.
 */
export function saleDocumentHold(
  documents: SaleDocuments | undefined,
): { gap: string } | { waits: true } | undefined {
  const giftAnnuities = documents?.giftAnnuityForms ?? [];
  if (giftAnnuities.length > 0) return { gap: giftAnnuityGap(giftAnnuities) };
  const forms = documents?.unreportedForms1099S ?? [];
  if (forms.length > 0) {
    return {
      gap: `Form 1099-S ${forms.join(", ")}: no business property sale, installment sale or like-kind exchange names it (form1099SKey). A main home or other real estate it reports goes on Form 8949 (irs-1040sd-inst-2025::sec::sale-of-your-home::b01, capital-assets-held-for::b02), with the main home exclusion of Pub. 523; the engine has no Form 8949 row for such a sale yet.`,
    };
  }
  return (documents?.waitingFor.length ?? 0) > 0 ? { waits: true } : undefined;
}
