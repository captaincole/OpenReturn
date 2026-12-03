/*
 * A sale of real estate that is a capital asset: a main home, other real
 * estate held for personal use (a vacation home), or investment real estate
 * (land). One fact per sale. Business or rental real estate is a business
 * property sale (businessPropertySale.ts, Form 4797), not this fact.
 *
 * The sale names its Form 1099-S when one came (form1099SKey), as the other
 * sale facts do. "Report the sale or exchange of your main home on Form 8949
 * if: You can't exclude all of your gain from income, or You received a Form
 * 1099-S" (irs-1040sd-inst-2025::sec::sale-of-your-home::b01). The rows are
 * built in federal/schedule-d/realEstateSales.ts.
 */

type FactRow = { key: string; value: unknown; category: string };

/* main_home: the taxpayer's main home; personal: other real estate held for personal use; investment: held for investment. */
export type RealEstateUse = "main_home" | "personal" | "investment";

export const REAL_ESTATE_USES: readonly RealEstateUse[] = ["main_home", "personal", "investment"];

/*
 * The answers of the exclusion of gain on a main home (Pub. 523; 26 U.S.C. 121).
 * "If you qualify for an exclusion on your home sale, up to $250,000 ($500,000
 * if married and filing jointly) of your gain will be tax free"
 * (irs-pub-523-2025::sec::how-much-is-taxable::b02).
 */
export interface MainHomeExclusion {
  /*
   * The sale passes Pub. 523's eligibility test: the home was owned and lived
   * in as the main home for 2 of the 5 years before the sale, and no gain on
   * another home was excluded in the 2 years before it
   * (irs-pub-523-2025::sec::eligibility-test; how-much-is-taxable::b01).
   */
  meetsEligibilityTest: boolean;
  /*
   * A joint return only: both spouses meet the use test, and neither excluded
   * gain on another home in the 2 years before the sale (one spouse meeting the
   * ownership test is enough): the $500,000 maximum
   * (irs-1040sd-inst-2025::sec::sale-of-your-home::b01).
   */
  bothSpousesQualify?: boolean;
  /*
   * When the test is not met: the reduced maximum exclusion of Pub. 523's
   * partial exclusion (a move for work or health, or an unforeseeable event),
   * in dollars. Absent: no partial exclusion.
   */
  reducedMaximumExclusion?: number;
  /* The gain from nonqualified use after 2008 (Pub. 523 Worksheet 2), which no exclusion covers. Absent: none. */
  nonqualifiedUseGain?: number;
  /*
   * Depreciation claimed on the home after May 6, 1997 (a home office): "The
   * exclusion of gain doesn't apply to any gain from depreciation adjustments
   * attributable to periods after May 6, 1997"
   * (irs-pub-523-2025::sec::reporting-gain-or-loss-on-your-home::b02). Absent: none.
   */
  depreciationAfterMay1997?: number;
}

export interface RealEstateSaleFactValue {
  /* Column (a): the address or a legal description of the property (Form 1099-S box 3). */
  description: string;
  /* "MM/DD/YYYY", or "INHERITED". */
  dateAcquired: string;
  /* "MM/DD/YYYY": the date of closing (Form 1099-S box 1). */
  dateSold: string;
  /* The Form 1099-S that reports the sale; absent: none came. */
  form1099SKey?: string;
  /* The gross proceeds when no Form 1099-S came; with a form, its box 2 is the proceeds. */
  grossProceeds?: number;
  /* The adjusted basis of the property (Pub. 523 Worksheet 2). */
  basis: number;
  /* Selling expenses (commissions, transfer taxes) not taken off the proceeds or basis shown. Absent: none. */
  sellingExpenses?: number;
  use: RealEstateUse;
  /* Required for a main home. */
  mainHome?: MainHomeExclusion;
}

export interface RealEstateSaleFact {
  key: string;
  value: RealEstateSaleFactValue;
}

const CATEGORY = "capital_gains";
const PREFIX = "real_estate_sale";

export function makeRealEstateSaleFactKey(saleSlug: string): string {
  return `${PREFIX}.${saleSlug}`;
}

export function isRealEstateSaleFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === PREFIX && parts[1] !== "";
}

/*
 * The key the engine asks for a Form 1099-S that no sale names:
 * payer.<slug>.1099s.<id> → real_estate_sale.<slug>-<id>.
 */
export function realEstateSaleKeyForForm(form1099SKey: string): string {
  const parts = form1099SKey.split(".");
  return makeRealEstateSaleFactKey(`${parts[1] ?? ""}-${parts[3] ?? ""}`);
}

const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isOptionalAmount = (value: unknown): boolean => value === undefined || isAmount(value);
const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

function isExclusion(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  return (
    typeof fields.meetsEligibilityTest === "boolean" &&
    (fields.bothSpousesQualify === undefined || typeof fields.bothSpousesQualify === "boolean") &&
    isOptionalAmount(fields.reducedMaximumExclusion) &&
    isOptionalAmount(fields.nonqualifiedUseGain) &&
    isOptionalAmount(fields.depreciationAfterMay1997)
  );
}

/* Every field the rows need, a main home's answers included. */
export function isRealEstateSale(value: unknown): value is RealEstateSaleFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  const use = fields.use as RealEstateUse;
  return (
    isText(fields.description) &&
    isText(fields.dateAcquired) &&
    isText(fields.dateSold) &&
    (fields.form1099SKey !== undefined || isAmount(fields.grossProceeds)) &&
    isOptionalAmount(fields.grossProceeds) &&
    isAmount(fields.basis) &&
    isOptionalAmount(fields.sellingExpenses) &&
    REAL_ESTATE_USES.includes(use) &&
    (use !== "main_home" || isExclusion(fields.mainHome))
  );
}

/* Every real estate sale fact, well formed or not, in the order recorded. */
export function getRealEstateSaleFacts(facts: ReadonlyArray<FactRow>): FactRow[] {
  return facts.filter((row) => row.category === CATEGORY && isRealEstateSaleFactKey(row.key));
}
