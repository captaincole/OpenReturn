/*
 * A foreign corporation of which the filer is an officer, director or
 * shareholder: the entity that Form 5471 reports, defined once. "Complete a
 * separate Form 5471 and all applicable schedules for each applicable foreign
 * corporation" (irs-5471-inst-2025::sec::who-must-file::b01), so one fact per
 * corporation, keyed by a slug: foreign_corporation.<slug>. The fact holds the
 * corporation's identity, the filer's categories and stock percentage, and
 * the answers of the schedules printed inside Form 5471
 * (foreignCorporationSchedules.ts). The entity's own return stays out of the
 * engine: every amount is the filer's stated answer from its books.
 *
 * The separate schedules (Schedules E, G-1, H, I-1, J, M, O, P, Q and R) each
 * attach their own fact to the same slug, one part key per schedule:
 * foreign_corporation.<slug>.<part> (makeForeignCorporationPartFactKey), read
 * with getForeignCorporationPartFacts. A part fact never changes the main fact.
 */

import type {
  ForeignCorporationBalanceSheet,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationShareholder,
  ForeignCorporationShareholderIncome,
  ForeignCorporationStockClass,
} from "./foreignCorporationSchedules.js";

type FactRow = { key: string; value: unknown; category: string };

/* Item B: the categories of filer (irs-5471-inst-2025::sec::categories-of-filers::b01 and after). */
export type ForeignCorporationFilerCategory =
  "1a" | "1b" | "1c" | "2" | "3" | "4" | "5a" | "5b" | "5c";

export const FOREIGN_CORPORATION_FILER_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "1a",
  "1b",
  "1c",
  "2",
  "3",
  "4",
  "5a",
  "5b",
  "5c",
];

/* Item G: the alternative information codes of Rev. Proc. 2019-40 (::item-g-alternative-information-code::b01). */
export type AlternativeInformationCode = "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08";

/* Item H: one person on whose behalf this return is filed (::item-h-person-s-on-whose-behalf-this::b01). */
export interface ForeignCorporationOtherFiler {
  name: string;
  address: string;
  identifyingNumber: string;
  shareholder?: boolean;
  officer?: boolean;
  director?: boolean;
}

/* Line 2b: a U.S. income tax return the corporation filed for the period. */
export interface ForeignCorporationUsReturn {
  taxableIncomeOrLoss: number;
  /* After all credits. */
  incomeTaxPaid: number;
}

export interface ForeignCorporationFactValue {
  /* Who files: the taxpayer, or the spouse on a joint return. */
  owner: "taxpayer" | "spouse";
  /*
   * Item B, after the exceptions of each category: a category whose exception
   * applies is left out, and a corporation with no category files no Form 5471.
   * Schedule I amounts on a fact with no category make Schedule 1 line 8n a
   * gap: another person may file for the filer, and the inclusion is still the
   * filer's (federal/5471/receivers.ts).
   * Both 4 and 5a: the form checks 4 only (::item-b-category-of-filer::b01).
   */
  categories: ForeignCorporationFilerCategory[];
  /*
   * Whether the filer owns stock of the corporation within the meaning of
   * section 958(a) (directly or indirectly), rather than solely constructively
   * under section 958(b). Required for Form 8992 under 26 CFR § 1.6038-5(d).
   * Absent: true.
   */
  ownsSection958aStock?: boolean;
  /* Item C: the percentage of the voting stock owned at the end of the corporation's annual accounting period: 100 for all of it. */
  votingStockPercentage: number;
  /* The annual accounting period: the tax year that ends with or within 2025 (::identifying-information::b01), as YYYY-MM-DD. */
  periodBeginning: string;
  periodEnding: string;
  /* Item D: the final year of the corporation's existence (::item-d-final-year::b01). Absent: no. */
  finalReturn?: boolean;
  /* Item E: excepted specified foreign financial assets are reported on this form. Absent: no. */
  exceptedForeignFinancialAssets?: boolean;
  /* Items F and G: the code of the alternative information used. Absent: none used. */
  alternativeInformationCode?: AlternativeInformationCode;
  /* Item H: the other persons whose filing requirement this return satisfies. Absent: none. */
  otherFilers?: ForeignCorporationOtherFiler[];
  /* The summary filing of Rev. Proc. 92-70 for a dormant foreign corporation: page 1 only (::dormant-foreign-corporations::b01). */
  dormantSummaryFiling?: boolean;

  /* Line 1a. */
  name: string;
  address: string;
  /* Line 1b(1), if any; line 1b(2), required when there is no EIN; line 1b(3), the earlier ones. */
  ein?: string;
  referenceId?: string;
  previousReferenceIds?: string[];
  /* Lines 1c to 1h. */
  country: string;
  incorporationDate: string;
  principalPlaceOfBusiness: string;
  businessActivityCode: string;
  businessActivity: string;
  /* ISO 4217: "EUR", "USD" (::item-h-person-s-on-whose-behalf-this::b08). */
  functionalCurrency: string;
  /*
   * The dollar approximate separate transactions method (26 CFR 1.985-3): even
   * when functionalCurrency is "USD", Schedule C still requires local
   * hyperinflationary currency amounts in its Functional Currency column
   * (irs-5471-inst-2025::sec::schedule-c::b01). Absent: no (Schedule H's own
   * usesDastm flag is also checked).
   */
  usesDastm?: boolean;

  /* Line 2a, if any: name, address and identifying number of the U.S. branch office or agent. */
  usBranchOrAgent?: string;
  /* Line 2b, if a U.S. income tax return was filed. */
  usIncomeTaxReturn?: ForeignCorporationUsReturn;
  /* Line 2c. */
  statutoryAgent?: string;
  /* Line 2d: the custodian of the books and records and their location, if different. */
  booksCustodian?: string;

  /* The schedules inside Form 5471: each is asked only of the categories that complete it. */
  stockClasses?: ForeignCorporationStockClass[]; // Schedule A
  usShareholders?: ForeignCorporationShareholder[]; // Schedule B, Part I
  directShareholders?: ForeignCorporationShareholder[]; // Schedule B, Part II
  incomeStatement?: ForeignCorporationIncomeStatement; // Schedule C
  balanceSheet?: ForeignCorporationBalanceSheet; // Schedule F
  otherInformation?: ForeignCorporationOtherInformation; // Schedule G
  shareholderIncome?: ForeignCorporationShareholderIncome; // Schedule I
}

export interface ForeignCorporationFact {
  key: string;
  slug: string;
  value: ForeignCorporationFactValue;
}

const FOREIGN_CORPORATION_CATEGORY = "foreign";
const FOREIGN_CORPORATION_PREFIX = "foreign_corporation.";
const KEY_SEPARATOR = ".";

export function makeForeignCorporationFactKey(slug: string): string {
  return `${FOREIGN_CORPORATION_PREFIX}${slug}`;
}

/* A separate schedule's fact for the same corporation: foreign_corporation.<slug>.<part> ("schedule_j"). */
export function makeForeignCorporationPartFactKey(slug: string, part: string): string {
  return `${FOREIGN_CORPORATION_PREFIX}${slug}${KEY_SEPARATOR}${part}`;
}

/* The parts of a foreign corporation key: [slug] for the main fact, [slug, part] for a separate schedule's. */
function keyParts(key: string): string[] | undefined {
  if (!key.startsWith(FOREIGN_CORPORATION_PREFIX)) return undefined;
  const parts = key.slice(FOREIGN_CORPORATION_PREFIX.length).split(KEY_SEPARATOR);
  return parts.every((part) => part !== "") ? parts : undefined;
}

export function isForeignCorporationFactKey(key: string): boolean {
  return keyParts(key)?.length === 1;
}

export function isForeignCorporationPartFactKey(key: string): boolean {
  return keyParts(key)?.length === 2;
}

/* The corporation's slug of a main or part key; undefined for another key. */
export function foreignCorporationSlugOf(key: string): string | undefined {
  return keyParts(key)?.[0];
}

/* Every corporation, in the order recorded: the order of the Forms 5471. */
export function getForeignCorporationFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationFact[] {
  return facts
    .filter((row) => row.category === FOREIGN_CORPORATION_CATEGORY)
    .filter((row) => isForeignCorporationFactKey(row.key))
    .map((row) => ({
      key: row.key,
      slug: foreignCorporationSlugOf(row.key) as string,
      value: row.value as ForeignCorporationFactValue,
    }));
}

/* A separate schedule's facts ("schedule_j"), one per corporation that has one; the schedule's module types the value. */
export function getForeignCorporationPartFacts(
  facts: ReadonlyArray<FactRow>,
  part: string,
): Array<{ key: string; slug: string; value: unknown }> {
  return facts
    .filter((row) => row.category === FOREIGN_CORPORATION_CATEGORY)
    .filter((row) => keyParts(row.key)?.[1] === part && isForeignCorporationPartFactKey(row.key))
    .map((row) => ({
      key: row.key,
      slug: foreignCorporationSlugOf(row.key) as string,
      value: row.value,
    }));
}
