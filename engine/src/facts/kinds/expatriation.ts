/*
 * Form 8854: a person who gave up U.S. citizenship or ended long-term residency
 * (irs-8854-inst-2025::sec::who-must-file::b01). No official document holds
 * these answers, so each is a stated fact, category "foreign". The return has
 * one expatriate: the general fact says whether it is the taxpayer or the spouse.
 *
 * - expatriation.general: Part I, for every filer.
 * - expatriation.tests: Part II, Section A (initial statement).
 * - expatriation.balance_sheet: Part II, Section B (initial statement).
 * - expatriation.excepted_items: Part II, Section C, line 1 (a covered expatriate).
 * - expatriation.property.<slug>: one row of Section C, line 2 each, in the order recorded.
 * - expatriation.annual: Part III (annual statement).
 *
 * Every amount is in U.S. dollars: the form asks for them in dollars
 * (Section B heading), on the day the line names.
 */

type FactRow = { key: string; value: unknown; category: string };

const CATEGORY = "foreign";

export const EXPATRIATION_GENERAL_KEY = "expatriation.general";
export const EXPATRIATION_TESTS_KEY = "expatriation.tests";
export const EXPATRIATION_BALANCE_SHEET_KEY = "expatriation.balance_sheet";
export const EXPATRIATION_EXCEPTED_ITEMS_KEY = "expatriation.excepted_items";
export const EXPATRIATION_ANNUAL_KEY = "expatriation.annual";
const PROPERTY_PREFIX = "expatriation.property.";

/*
 * Line 5: a former citizen, a long-term resident, or a long-term resident who
 * ended residency by starting to be treated as a resident of a treaty country
 * (who-must-file::b04, last bullet).
 */
export type ExpatriateStatus = "citizen" | "long_term_resident" | "long_term_resident_treaty";

export interface Citizenship {
  country: string;
  /* YYYY-MM-DD: the date the person became a citizen, by birth included (line-6::b01). */
  date: string;
}

export interface ExpatriationGeneralValue {
  /* Who on the return expatriated. Absent: the taxpayer. */
  person?: "taxpayer" | "spouse";
  status: ExpatriateStatus;
  /*
   * YYYY-MM-DD, under section 877A(g)(3) (line-5::b01). For a treaty-country
   * resident it is the date the person began to be treated as a resident there.
   */
  expatriationDate: string;
  /* Line 1: the mailing address and telephone number after expatriation, one or two lines. */
  mailingAddress: string[];
  /* Line 2: the principal foreign residence; absent when it is the line 1 address. */
  foreignResidenceAddress?: string[];
  /* Line 3: the country of tax residence; absent when it is the country of line 2. */
  taxResidenceCountry?: string;
  /* Line 6: every country of which the person is a citizen, the United States included. */
  citizenships: Citizenship[];
  /* Line 7: a former citizen only. */
  becameCitizenBy?: "birth" | "naturalization";
  /* Lines 8a, 8b, 8c: YYYY-MM-DD, each when it applies (line-8a::b01, line-8b::b01, line-8c::b01). */
  lawfulPermanentResidentDate?: string;
  permanentResidenceEndedByOrderDate?: string;
  greenCardRelinquishedDate?: string;
}

/* Section A (irs-8854-inst-2025::sec::line-1-2::b01 to line-7-2::b01). */
export interface ExpatriationTestsValue {
  /*
   * Line 1: the U.S. income tax liability after foreign tax credits of each of
   * the 5 tax years ending before the expatriation date, the 1st year before
   * first. For 2024: Form 1040 line 24 less Schedule 3 line 1.
   */
  taxLiabilities: [number, number, number, number, number];
  /* Line 3: significant changes in assets and liabilities in the 5 years. */
  significantAssetChanges: boolean;
  /* Line 4: a dual citizen at birth, still a citizen and tax resident of the other country. */
  dualCitizenAtBirth: boolean;
  /* Line 5, asked only after a Yes on line 4: a U.S. resident not more than 10 of the last 15 tax years. */
  residentNotMoreThan10Of15Years?: boolean;
  /* Line 6: under age 18½ on the expatriation date and a U.S. resident not more than 10 tax years. */
  minorWithTenYearsOrLess: boolean;
  /* Line 7: certifies compliance with every federal tax obligation for the 5 preceding years. */
  certifiesCompliance: boolean;
}

/* One balance sheet row: column (a) FMV and column (b) U.S. adjusted basis. */
export interface BalanceSheetRow {
  fmv: number;
  basis?: number;
}

/* Section B, lines 1 to 19 (line 5a is a part of line 5), each absent when none. */
export type BalanceSheetAssetLine =
  | "cash"
  | "usMarketableStock"
  | "foreignMarketableStock"
  | "usNonmarketableStock"
  | "foreignNonmarketableStock"
  | "pensions"
  | "deferredCompensation"
  | "partnershipInterests"
  | "assetsHeldInTrust"
  | "trustBeneficialInterests"
  | "usIntangibles"
  | "foreignIntangibles"
  | "loansToUsPersons"
  | "loansToForeignPersons"
  | "usRealProperty"
  | "foreignRealProperty"
  | "usBusinessProperty"
  | "foreignBusinessProperty"
  | "otherAssets";

export interface ExpatriationBalanceSheetValue {
  assets: Partial<Record<BalanceSheetAssetLine, BalanceSheetRow>>;
  /* Line 5a: the part of line 5 that is stock of would-be controlled foreign corporations (line-5a::b01). */
  controlledForeignStock?: BalanceSheetRow;
  /* Line 5b: the name and address, then the EIN, of each such company. */
  controlledForeignCompany?: { nameAndAddress: string; ein?: string };
  installmentObligations?: number;
  mortgages?: number;
  otherLiabilities?: number;
}

/* Section C, line 1 (line-1a::b03, line-1b::b01, line-1c::b01, line-1d::b01). */
export interface ExpatriationExceptedItemsValue {
  eligibleDeferredCompensation: boolean;
  ineligibleDeferredCompensation: boolean;
  specifiedTaxDeferredAccount: boolean;
  nongrantorTrustBeneficiary: boolean;
  /* The section 877A(f)(4)(B) election, with an IRS valuation letter ruling (line-1d::b02). */
  electsTrustValueTreatment?: boolean;
}

/* One property deemed sold on the day before the expatriation date (Section C, line 2). */
export interface ExpatriationPropertyValue {
  description: string;
  /* Column (b): the FMV on the day before the expatriation date. */
  fmv: number;
  /* The cost or other basis before the residency rule of column (c). */
  basis: number;
  /*
   * The FMV on the date the person first became a U.S. resident, for property
   * held then: column (c) cannot be less ("Generally, the cost or other basis
   * in this column cannot be less than the FMV of the property on the date you
   * first became a U.S. resident", line-2-3::b02). Absent: no such date.
   */
  fmvWhenFirstResident?: number;
  /* The irrevocable section 877A(h)(2) election: column (c) is the basis, marked "(h)(2)". */
  electsSection877AH2?: boolean;
  /*
   * Column (f): Form 4797 for business or depreciated rental property, Form
   * 8949 for personal property such as stock or a residence
   * (asset-a-1-800-000-801-000-999-000::b03), or another schedule or form
   * ("for example, Form 4797 or Form 8949", ::b01); omitted when none applies
   * (such as cash with zero gain or loss).
   */
  reportedOn?: "form_8949" | "form_4797" | (string & {});
  /* The irrevocable election to defer the tax on this property (Section D). */
  defersTax?: boolean;
}

export interface ExpatriationProperty {
  key: string;
  value: ExpatriationPropertyValue;
}

/* Part III, line 1: property whose tax was deferred on a prior-year Form 8854. */
export interface DeferredPropertyRow {
  description: string;
  /* Column (b): the mark-to-market gain or (loss) on the prior-year Form 8854. */
  priorGainOrLoss: number;
  /* Column (c): the tax deferred on the prior-year Form 8854. */
  priorTaxDeferred: number;
  /* Column (d): YYYY-MM-DD, when disposed of in 2025. */
  dispositionDate?: string;
}

/* Part III, lines 2 and 3: one distribution and the tax withheld at source. */
export interface ExpatriateDistribution {
  /* The part that would be in gross income for a U.S. citizen or resident (line-2-5::b01, line-3-4::b01). */
  amount: number;
  withheld?: number;
}

export interface ExpatriationAnnualValue {
  deferredProperties: DeferredPropertyRow[];
  /* Line 2: an eligible deferred compensation item was reported on an earlier Form 8854. */
  hasEligibleDeferredCompensation: boolean;
  eligibleDeferredCompensationDistributions?: ExpatriateDistribution[];
  /*
   * Line 3: an interest in a nongrantor trust was reported on an earlier Form
   * 8854, and the person did not elect to be treated as having received its
   * value (the exception of line-3-4::b01).
   */
  isNongrantorTrustBeneficiary: boolean;
  nongrantorTrustDistributions?: ExpatriateDistribution[];
}

function valueOf<T>(facts: ReadonlyArray<FactRow>, key: string): T | undefined {
  const row = facts.find((fact) => fact.category === CATEGORY && fact.key === key);
  return row === undefined ? undefined : (row.value as T);
}

export const expatriationGeneral = (facts: ReadonlyArray<FactRow>) =>
  valueOf<ExpatriationGeneralValue>(facts, EXPATRIATION_GENERAL_KEY);
export const expatriationTests = (facts: ReadonlyArray<FactRow>) =>
  valueOf<ExpatriationTestsValue>(facts, EXPATRIATION_TESTS_KEY);
export const expatriationBalanceSheet = (facts: ReadonlyArray<FactRow>) =>
  valueOf<ExpatriationBalanceSheetValue>(facts, EXPATRIATION_BALANCE_SHEET_KEY);
export const expatriationExceptedItems = (facts: ReadonlyArray<FactRow>) =>
  valueOf<ExpatriationExceptedItemsValue>(facts, EXPATRIATION_EXCEPTED_ITEMS_KEY);
export const expatriationAnnual = (facts: ReadonlyArray<FactRow>) =>
  valueOf<ExpatriationAnnualValue>(facts, EXPATRIATION_ANNUAL_KEY);

export function makeExpatriationPropertyFactKey(slug: string): string {
  return `${PROPERTY_PREFIX}${slug}`;
}

export function isExpatriationPropertyFactKey(key: string): boolean {
  const slug = key.slice(PROPERTY_PREFIX.length);
  return key.startsWith(PROPERTY_PREFIX) && slug !== "" && !slug.includes(".");
}

/* Every property fact, in the order recorded: the order of the Section C rows. */
export function expatriationProperties(facts: ReadonlyArray<FactRow>): ExpatriationProperty[] {
  return facts
    .filter((row) => row.category === CATEGORY && isExpatriationPropertyFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as ExpatriationPropertyValue }));
}
