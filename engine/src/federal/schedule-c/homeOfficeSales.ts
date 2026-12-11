/*
 * The home office's gross income limit counts Form 4797 amounts of the
 * business: "B. Enter any gain derived from the business use of your home and
 * shown on Form 8949 ... or Form 4797"; "D. Enter the total amount of any
 * losses ... shown on Form 8949 ... or Form 4797 that are allocable to the
 * business, but not allocable to the business use of the home"
 * (irs-1040sc-inst-2025::sec::line-1-2::b01; Form 8829 line 8 the same,
 * irs-8829-inst-2025::sec::part-ii::b01; section 280A(c)(5)). A Form 4797 sale
 * names its business (businessId). Form 4797 is figured after Schedule C (its
 * passive limit reads Form 8582, which reads Schedule 1 line 3), so the limit
 * reads each sale's gain or loss from the sale facts, as Form 4797 does
 * (federal/4797/saleAmount.ts). A sale of real property states whether it is
 * the home's business part (partOfHome): its gain is line B and its loss is
 * not line D. Every other sale's loss is line D, and its gain is not counted.
 * A sale Form 4797 cannot figure leaves a range: the most it can lose, and
 * any gain when it can be the home's; line 30 is a gap only when the range
 * could change it (lines.ts). A main home sold with depreciation after May 6,
 * 1997 (an office inside the home) has a Form 8949 gain that no exclusion
 * covers, and the engine does not carry that gain yet (Schedule D line 19 is a
 * gap for it, schedule-d/saleDocuments.ts): it can be line B of any business
 * with a home office, so it is a range too.
 */

import type { BusinessFactValue, BusinessForm4797Sales } from "../../facts/kinds/business.js";
import {
  readBusinessPropertySaleFacts,
  type BusinessPropertySaleFact,
} from "../../facts/kinds/businessPropertySale.js";
import { getRealEstateSaleFacts, isRealEstateSale } from "../../facts/kinds/realEstateSale.js";
import { atLeast, sum } from "../../money.js";
import { saleAmounts, type SaleAmount } from "../4797/saleAmount.js";

type FactRow = { key: string; value: unknown; category: string };

const BUSINESS_PREFIX = "business.";

export const FORM_4797_LIMIT_GAP =
  "A Form 4797 sale of this business that Form 4797 cannot figure, or a main home sold with depreciation whose Form 8949 gain the engine does not carry. The home office's gross income limit adds the gain from the home's business use and takes off the business's other losses (irs-1040sc-inst-2025::sec::line-1-2::b01, lines B and D), and that amount could change line 30 here.";

/* A sale of real property can be of the home: only its gain can be line B. */
const REAL_PROPERTY = new Set(["section_1250", "land"]);

const hasHomeOffice = (business: BusinessFactValue): boolean =>
  business.homeOffice !== undefined || business.homeOfficeActual !== undefined;

/* Whether the sale asks partOfHome: real property of a business with a home office. */
const asksPartOfHome = (sale: BusinessPropertySaleFact, business: BusinessFactValue): boolean =>
  hasHomeOffice(business) && REAL_PROPERTY.has(sale.value.kind);

/* Lines B and D of one business's sales, with the range of the sales Form 4797 cannot figure. */
function salesOfBusiness(
  named: BusinessPropertySaleFact[],
  business: BusinessFactValue,
  amounts: Map<string, SaleAmount>,
): BusinessForm4797Sales {
  const ofHome = (sale: BusinessPropertySaleFact) =>
    asksPartOfHome(sale, business) && sale.value.partOfHome === true;
  const figured = (sale: BusinessPropertySaleFact) => {
    const amount = amounts.get(sale.key);
    return amount !== undefined && "gainOrLoss" in amount ? amount.gainOrLoss : undefined;
  };
  const known = named.filter((sale) => figured(sale) !== undefined);
  const unknown = named.filter((sale) => figured(sale) === undefined);
  const homeGain = sum(...known.filter(ofHome).map((sale) => atLeast(0, figured(sale) ?? 0)));
  const otherLosses = sum(
    ...known.filter((sale) => !ofHome(sale)).map((sale) => atLeast(0, -(figured(sale) ?? 0))),
  );
  const waitsOn = named
    .filter((sale) => asksPartOfHome(sale, business) && sale.value.partOfHome === undefined)
    .map((sale) => sale.key);
  if (unknown.length === 0) {
    return { net: sum(...known.map((sale) => figured(sale) ?? 0)), homeGain, otherLosses, waitsOn };
  }
  // A sale cannot lose more than its adjusted basis plus its selling expenses.
  const lossBound = sum(
    ...unknown
      .filter((sale) => !ofHome(sale))
      .map(({ value }) =>
        atLeast(
          0,
          value.costOrOtherBasis - (value.depreciationAllowed ?? 0) + (value.expenseOfSale ?? 0),
        ),
      ),
  );
  const homeGainPossible = unknown.some(
    (sale) => asksPartOfHome(sale, business) && sale.value.partOfHome !== false,
  );
  return { homeGain, otherLosses, waitsOn, unfigured: { lossBound, homeGainPossible } };
}

/* A main home sold with depreciation after May 6, 1997 (homeExclusion.ts): its gain from the office is not carried. */
function homeSoldWithDepreciation(facts: ReadonlyArray<FactRow>): boolean {
  return getRealEstateSaleFacts(facts).some(
    ({ value }) =>
      isRealEstateSale(value) &&
      value.use === "main_home" &&
      (value.mainHome?.depreciationAfterMay1997 ?? 0) > 0,
  );
}

/* A business's lines B and D with the home sale's gain added to the range of what is not figured. */
function withHomeSaleRange(sales: BusinessForm4797Sales): BusinessForm4797Sales {
  const lossBound = sales.unfigured?.lossBound ?? 0;
  return { ...sales, unfigured: { lossBound, homeGainPossible: true } };
}

/* Each business with its Form 4797 sales' lines B and D; unchanged when nothing can change them. */
export function withForm4797Sales<T extends { key: string; value: BusinessFactValue }>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const { sales } = readBusinessPropertySaleFacts(facts);
  const homeSale = homeSoldWithDepreciation(facts);
  if (sales.length === 0 && !homeSale) return businesses;
  const amounts = saleAmounts(facts);
  return businesses.map((business) => {
    const id = business.key.slice(BUSINESS_PREFIX.length);
    const named = sales.filter((sale) => sale.value.businessId === id);
    const withHome = homeSale && hasHomeOffice(business.value);
    if (named.length === 0 && !withHome) return business;
    const figured = salesOfBusiness(named, business.value, amounts);
    const form4797Sales = withHome ? withHomeSaleRange(figured) : figured;
    return { ...business, value: { ...business.value, form4797Sales } };
  });
}

/* The sale facts whose partOfHome answer the business's line 30 waits on. */
export function partOfHomeAnswersOpen(business: BusinessFactValue): string[] {
  return business.form4797Sales?.waitsOn ?? [];
}

/*
 * The gross income limit: Schedule C line 29 plus line B less line D
 * (Simplified Method Worksheet line 1; Form 8829 line 8). Line 29 itself when
 * no sale names the business.
 */
export function grossIncomeLimit(business: BusinessFactValue, line29: number): number {
  const sales = business.form4797Sales;
  if (sales === undefined) return line29;
  return line29 + sales.homeGain - sales.otherLosses;
}
