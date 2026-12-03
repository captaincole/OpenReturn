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
 * (realEstateSales.ts). A Form 1099-S that no fact names waits for its sale.
 */

import { distributionSales, mergeDocumentSales, type DocumentSales } from "./distributionSales.js";
import { giftAnnuityFormKeys, giftAnnuityGap, giftAnnuitySales } from "./giftAnnuitySales.js";
import { realEstateSales, unnamedForms1099S } from "./realEstateSales.js";

type FactRow = { key: string; value: unknown; category: string };

/* What Schedule D reads: the answers it waits for and the documents that hold its lines. */
export interface SaleDocuments {
  /* The answers to ask, and the documents that wait for them. */
  waitingFor: string[];
  waitingForms: string[];
  /* The Forms 1099-S that no sale names: each files Schedule D and waits for its sale. */
  unreportedForms1099S: string[];
  /* The Forms 1099-R of a charitable gift annuity with box 3 (giftAnnuitySales.ts). */
  giftAnnuityForms: string[];
  /* The main home sales with depreciation after May 6, 1997 (realEstateSales.ts). */
  homeDepreciationSales: string[];
}

/* Every Form 8949 row that a document other than Form 1099-B or 1099-DA gives (resolverInputs.ts). */
export function documentSales(
  facts: ReadonlyArray<FactRow>,
  decisionByKey: ReadonlyMap<string, unknown> = new Map(),
): DocumentSales {
  return mergeDocumentSales([
    distributionSales(facts),
    giftAnnuitySales(facts),
    realEstateSales(facts, decisionByKey),
  ]);
}

export function saleDocuments(facts: ReadonlyArray<FactRow>): SaleDocuments {
  const distributions = distributionSales(facts);
  const homes = realEstateSales(facts);
  const unnamed = unnamedForms1099S(facts);
  return {
    waitingFor: [
      ...distributions.waitingFor,
      ...homes.waitingFor,
      ...unnamed.map(([, saleKey]) => saleKey),
    ],
    waitingForms: [...distributions.waitingForms, ...homes.waitingForms],
    unreportedForms1099S: unnamed.map(([formKey]) => formKey),
    giftAnnuityForms: giftAnnuityFormKeys(facts),
    homeDepreciationSales: homes.depreciationGaps,
  };
}

/*
 * The Unrecaptured Section 1250 Gain Worksheet takes a home's depreciation
 * after May 6, 1997 (irs-pub-523-2025::sec::reporting-gain-or-loss-on-your-home::b02);
 * the engine's line 19 does not read a home sale yet, so line 19 is a gap
 * (partIII.ts). Undefined when no home sale had depreciation.
 */
export function homeDepreciationGap(documents: SaleDocuments | undefined): string | undefined {
  const keys = documents?.homeDepreciationSales ?? [];
  if (keys.length === 0) return undefined;
  return `${keys.join(", ")}: the main home had depreciation after May 6, 1997, which no exclusion covers and which the Unrecaptured Section 1250 Gain Worksheet takes; the engine does not carry a home sale's depreciation to line 19 yet.`;
}

/*
 * Lines 7, 15 and 16 while a document's sale is not settled: a gap for a
 * charitable gift annuity (line 5b), blank while an answer is missing (it is
 * asked). Undefined when nothing holds them.
 */
export function saleDocumentHold(
  documents: SaleDocuments | undefined,
): { gap: string } | { waits: true } | undefined {
  const giftAnnuities = documents?.giftAnnuityForms ?? [];
  if (giftAnnuities.length > 0) return { gap: giftAnnuityGap(giftAnnuities) };
  return (documents?.waitingFor.length ?? 0) > 0 ? { waits: true } : undefined;
}
