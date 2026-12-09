/* The cases Form 8854's rules do not cover, each with the reason a binding prints. */

import type {
  BalanceSheetAssetLine,
  ExpatriationAnnualValue,
  ExpatriationBalanceSheetValue,
  ExpatriationExceptedItemsValue,
  ExpatriationGeneralValue,
  ExpatriationPropertyValue,
} from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8854FilingInfo, Form8854Initial } from "./filingInfo.js";
import { isCitizenByBirth } from "./lines.js";

/* "Section 877A applies to ... (expatriated) on or after June 17, 2008" (irs-8854-inst-2025::sec::general-instructions::b01). */
const SECTION_877A_START = "2008-06-17";
const LAST_DAY_OF_2025 = "2025-12-31";

/* The printed rows: Section C line 2 and Part III line 1 have 7, Part III lines 2 and 3 have 3. */
export const PROPERTY_ROWS = 7;
export const DISTRIBUTION_ROWS = 3;

const BEFORE_877A =
  "An expatriation before June 17, 2008 uses the 2018 Form 8854 with the year changed (irs-8854-inst-2025::sec::general-instructions::b01, b02); the engine prints only the 2025 form.";
const AFTER_2025 =
  "The expatriation date is after 2025: the 2025 Form 8854 is not the statement for it.";
const MORE_PROPERTY_ROWS =
  'More properties than the 7 rows of the form: "if you need additional entry lines, attach a statement" (irs-8854-inst-2025::sec::section-c-property-owned-on-date-of::b01), and the engine writes no statements.';
const H2_BY_BIRTH =
  "The section 877A(h)(2) basis election is for a naturalized citizen or a long-term resident (irs-8854-inst-2025::sec::line-2-3::b02), and this person became a citizen by birth.";
const MORE_ANNUAL_ROWS =
  "More rows than Part III prints (7 properties on line 1, 3 distributions on lines 2 and 3), and the engine writes no attached statements.";

/* Why the 2025 form is not this person's statement; undefined when it is. */
export function periodGap(expatriationDate: string): string | undefined {
  if (expatriationDate < SECTION_877A_START) return BEFORE_877A;
  if (expatriationDate > LAST_DAY_OF_2025) return AFTER_2025;
  return undefined;
}

const NO_PROPERTY_ROWS =
  'A covered expatriate with no Section C line 2 row, while the Section B balance sheet lists property: the mark-to-market tax "applies to most types of property interests you held on the date of your expatriation" (irs-8854-inst-2025::sec::taxation-under-section-877a::b01), and "an interest in property includes money or other property" (line-2-3::b01). The deemed sales are not stated.';

/*
 * Balance sheet lines that can hold items Section C line 2 leaves out when the
 * matching Section C line 1 question is Yes ("Deferred compensation items.
 * Specified tax deferred accounts. Interests in nongrantor trusts", line-2-3::b01):
 * line 6 pensions, line 7 deferred compensation, line 10 beneficial interests in trusts.
 * While exceptedItems is missing, skip them so Section C line 2 waits for line 1.
 */
function isExceptedAssetLine(
  line: BalanceSheetAssetLine,
  exceptedItems: ExpatriationExceptedItemsValue | undefined,
): boolean {
  if (line === "pensions" || line === "deferredCompensation") {
    return (
      exceptedItems === undefined ||
      exceptedItems.eligibleDeferredCompensation ||
      exceptedItems.ineligibleDeferredCompensation ||
      exceptedItems.specifiedTaxDeferredAccount
    );
  }
  if (line === "trustBeneficialInterests") {
    return exceptedItems === undefined || exceptedItems.nongrantorTrustBeneficiary;
  }
  return false;
}

/* The balance sheet holds property that line 2 must list. */
function listsProperty(
  balanceSheet: ExpatriationBalanceSheetValue | undefined,
  exceptedItems: ExpatriationExceptedItemsValue | undefined,
): boolean {
  const rows = Object.entries(balanceSheet?.assets ?? {}) as Array<
    [BalanceSheetAssetLine, { fmv: number } | undefined]
  >;
  return rows.some(
    ([line, row]) => !isExceptedAssetLine(line, exceptedItems) && (row?.fmv ?? 0) > 0,
  );
}

/* Why Section C line 2 cannot be printed; undefined when it can. */
export function deemedSalesGap(
  properties: readonly ExpatriationPropertyValue[],
  general: ExpatriationGeneralValue,
  balanceSheet?: ExpatriationBalanceSheetValue,
  exceptedItems?: ExpatriationExceptedItemsValue,
): string | undefined {
  if (properties.length > PROPERTY_ROWS) return MORE_PROPERTY_ROWS;
  if (properties.length === 0 && listsProperty(balanceSheet, exceptedItems)) {
    return NO_PROPERTY_ROWS;
  }
  if (
    isCitizenByBirth(general) &&
    properties.some((property) => property.electsSection877AH2 === true)
  ) {
    return H2_BY_BIRTH;
  }
  return undefined;
}

/* Why a Part III table cannot be printed; undefined when it can. */
export function annualGap(annual: ExpatriationAnnualValue): string | undefined {
  const longest = Math.max(
    (annual.eligibleDeferredCompensationDistributions ?? []).length,
    (annual.nongrantorTrustDistributions ?? []).length,
  );
  return annual.deferredProperties.length > PROPERTY_ROWS || longest > DISTRIBUTION_ROWS
    ? MORE_ANNUAL_ROWS
    : undefined;
}

const INCOME_NOT_CARRIED =
  "Form 8854 Section C puts income of the year of expatriation on the return that the engine does not carry there: each deemed sale is reported on Form 8949 or Form 4797 'as if the property had actually been sold' (irs-8854-inst-2025::sec::asset-a-1-800-000-801-000-999-000::b03), and the present value of an ineligible deferred compensation item or the whole of a specified tax deferred account goes on Form 1040 'or other schedule' (line-1b::b01, line-1c::b02). Neither Form 8949 nor Form 4797 has a source for a deemed sale, and the instructions name no line for the two items.";

const TRUST_VALUE_NOT_CARRIED =
  'The section 877A(f)(4)(B) election on Section C line 1d: the person is "treated as having received the value of my entire interest in the trust" the day before the expatriation date and certifies "that you have paid all tax due as a result of your election" (irs-8854-inst-2025::sec::line-1d::b02, b03). The instructions name no line of the return for that value, and the engine does not carry it.';

/*
 * Form 1040 line 9: a covered expatriate with a deemed-sale gain after the
 * exclusion, a deemed-sale loss, an ineligible deferred compensation item, a
 * specified tax deferred account or the trust-value election has income the
 * return must include; with Section C line 2 a gap, the deemed sales are not
 * known. The engine does not carry them (QUESTIONS.md, "Proposals for a
 * discussion").
 */
export function incomeGap(initial: Form8854Initial): string | undefined {
  if (initial.covered !== true) return undefined;
  const sale = initial.deemedSales.some(({ row }) => (row.columnE ?? 0) > 0 || row.columnD < 0);
  const items = initial.exceptedItems;
  const included =
    items?.ineligibleDeferredCompensation === true || items?.specifiedTaxDeferredAccount === true;
  if (sale || included) return INCOME_NOT_CARRIED;
  if (initial.deemedSalesGap !== undefined) return initial.deemedSalesGap;
  const trustValue =
    items?.nongrantorTrustBeneficiary === true && items.electsTrustValueTreatment === true;
  return trustValue ? TRUST_VALUE_NOT_CARRIED : undefined;
}

/* Form 1040 line 9: unsupported while Form 8854 holds income the return does not carry. */
export const expatriationIncomeGap = (info: Form8854FilingInfo): Unsupported | undefined =>
  info.form8854IncomeGap === undefined ? undefined : unsupported(info.form8854IncomeGap);
