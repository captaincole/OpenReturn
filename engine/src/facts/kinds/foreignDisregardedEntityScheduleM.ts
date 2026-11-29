/*
 * Schedule M (Form 8858): the year's transactions between a foreign
 * disregarded entity (FDE) or foreign branch (FB) and the filer or other
 * related entities. One fact per entity, attached to the entity's own fact
 * (foreignDisregardedEntity.ts) by its slug:
 * foreign_disregarded_entity.<slug>.schedule_m. The entity fact gives the
 * header; this fact holds only the amounts. The taxpayer states them from the
 * entity's books: no information return reports them.
 *
 * "A Schedule M (Form 8858) must be filed with each Form 8858 if the FDE or FB
 * entered into any transaction with the filer of the Form 8858 or other
 * related entities during the annual accounting period of the FDE or FB"
 * (irs-8858-inst-2025::sec::schedule-m-form::b01). An entity with none states
 * `noTransactions`, and no Schedule M files for it.
 *
 * Amounts are in the entity's functional currency (Form 8858 line 1j), as the
 * books print them. The engine translates each one into U.S. dollars at the
 * average exchange rate for the entity's tax year (schedule-m-form::b01). An
 * entity on DASTM has the U.S. dollar as its functional currency, so its
 * amounts are dollars.
 */

import { makeForeignDisregardedEntityFactKey } from "./foreignDisregardedEntity.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * One column of lines 1 through 21: each field is one line of the form; lines
 * 10 and 19 are figured. Absent: the line is blank. Every amount is 0 or more.
 */
export interface ScheduleMColumnAmounts {
  /* Line 1. */
  salesOfInventory?: number;
  /* Line 2. */
  salesOfPropertyRights?: number;
  /* Line 3. */
  compensationReceived?: number;
  /* Line 4. */
  commissionsReceived?: number;
  /* Line 5. */
  rentsRoyaltiesLicenseFeesReceived?: number;
  /* Line 6: for an FDE, dividends "that were not previously taxed under subpart F" (irs-8858-inst-2025::sec::line-6-2::b01). */
  dividendsReceived?: number;
  /* Line 7. */
  interestReceived?: number;
  /* Line 8. */
  loanGuaranteeFeesReceived?: number;
  /* Line 9. */
  otherReceived?: number;
  /* Line 11. */
  purchasesOfInventory?: number;
  /* Line 12. */
  purchasesOfTangibleProperty?: number;
  /* Line 13. */
  purchasesOfPropertyRights?: number;
  /* Line 14. */
  compensationPaid?: number;
  /* Line 15. */
  commissionsPaid?: number;
  /* Line 16. */
  rentsRoyaltiesLicenseFeesPaid?: number;
  /* Line 17. */
  interestPaid?: number;
  /* Line 18. */
  loanGuaranteeFeesPaid?: number;
  /*
   * Lines 20 and 21: "the largest outstanding balances during the year of
   * gross amounts borrowed from, and gross amounts loaned to, the related
   * parties" of the column; not cash flows, year-end, average or net balances
   * (irs-8858-inst-2025::sec::lines-20-and-21::b01).
   */
  largestAmountBorrowed?: number;
  largestAmountLoaned?: number;
}

/*
 * The columns (b) through (f). Each letter means the column of the set of
 * headings the tax owner uses (schedule-m-form::b02): a U.S. tax owner's set
 * has (b) to (e), and (b) is blank when the filer is the tax owner
 * (schedule-m-form::b04); a CFP's set has (b) to (e); only a CFC's set has (f).
 */
export type ScheduleMColumn = "b" | "c" | "d" | "e" | "f";

export interface ForeignDisregardedEntityScheduleMValue {
  /* The entity entered into no transaction with the filer or a related entity in its year: no Schedule M. */
  noTransactions?: boolean;
  /* The amounts of each column that has any; a column left out is blank. */
  columns?: Partial<Record<ScheduleMColumn, ScheduleMColumnAmounts>>;
}

export interface ForeignDisregardedEntityScheduleMFact {
  key: string;
  /* The entity's slug: the key of its own fact is foreign_disregarded_entity.<slug>. */
  slug: string;
  value: ForeignDisregardedEntityScheduleMValue;
}

const SCHEDULE_M_CATEGORY = "foreign";
const SCHEDULE_M_SUFFIX = "schedule_m";

export function makeForeignDisregardedEntityScheduleMFactKey(entitySlug: string): string {
  return `${makeForeignDisregardedEntityFactKey(entitySlug)}.${SCHEDULE_M_SUFFIX}`;
}

/* The slug of a Schedule M key, or undefined for any other key. */
function scheduleMSlugOf(key: string): string | undefined {
  const parts = key.split(".");
  if (parts.length !== 3 || parts[2] !== SCHEDULE_M_SUFFIX) return undefined;
  return makeForeignDisregardedEntityScheduleMFactKey(parts[1]) === key && parts[1] !== ""
    ? parts[1]
    : undefined;
}

export function isForeignDisregardedEntityScheduleMFactKey(key: string): boolean {
  return scheduleMSlugOf(key) !== undefined;
}

/* Every Schedule M fact, in the order recorded. */
export function getForeignDisregardedEntityScheduleMFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignDisregardedEntityScheduleMFact[] {
  return facts
    .filter((row) => row.category === SCHEDULE_M_CATEGORY)
    .flatMap((row) => {
      const slug = scheduleMSlugOf(row.key);
      return slug === undefined
        ? []
        : [{ key: row.key, slug, value: row.value as ForeignDisregardedEntityScheduleMValue }];
    });
}
