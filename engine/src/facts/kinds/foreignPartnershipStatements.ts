/*
 * Form 8865: the foreign partnership's own statements, as the partnership's
 * books give them, for the schedules inside Form 8865: Schedule B (income
 * statement), Schedule K (partners' distributive share items), Schedule L
 * (balance sheets per books), Schedule M (balance sheets for interest
 * allocation), Schedule M-1 (book to return reconciliation), Schedule M-2
 * (partners' capital accounts) and Schedule N (transactions with related
 * persons). One fact per partnership, category foreign, key
 * foreign_partnership.<slug>.statements: the slug of the partnership's fact
 * (foreignPartnership.ts). A Category 1 filer states it for every schedule; a
 * Category 2 filer only for Schedule N.
 *
 * Each schedule's lines are keyed by the line number the form prints. Every
 * amount is in the partnership's functional currency, signed (a loss is
 * negative), and optional: absent means the partnership has none, and its
 * line prints blank. The form computes every total itself. These are the
 * partnership's figures, never the filer's: no form of the filer's return
 * reads them.
 */

import { makeForeignPartnershipPartKey } from "./foreignPartnership.js";

type FactRow = { key: string; value: unknown; category: string };

/* Schedule B lines the partnership states; 1c, 3, 8, 16c, 21 and 22 are computed. */
export const SCHEDULE_B_STATED_LINES = [
  "1a",
  "1b",
  "2",
  "4",
  "5",
  "6",
  "7",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16a",
  "16b",
  "17",
  "18",
  "19",
  "20",
] as const;
export type ScheduleBStatedLine = (typeof SCHEDULE_B_STATED_LINES)[number];

/* Schedule K amount lines the partnership states; 1, 3c and 4c are computed. */
export const SCHEDULE_K_STATED_LINES = [
  "2",
  "3a",
  "3b",
  "4a",
  "4b",
  "5",
  "6a",
  "6b",
  "6c",
  "7",
  "8",
  "9a",
  "9b",
  "9c",
  "10",
  "12",
  "13a",
  "13b",
  "14a",
  "14b",
  "14c",
  "15a",
  "15b",
  "15c",
  "17a",
  "17b",
  "17c",
  "17d",
  "17e",
  "17f",
  "18a",
  "18b",
  "18c",
  "19a",
  "19b",
  "20a",
  "20b",
  "21",
] as const;
export type ScheduleKStatedLine = (typeof SCHEDULE_K_STATED_LINES)[number];

/* Schedule K lines with a type next to the amount: 11, 13c, 13d, 15d, 15e and 15f. */
export const SCHEDULE_K_TYPED_LINES = ["11", "13c", "13d", "15d", "15e", "15f"] as const;
export type ScheduleKTypedLine = (typeof SCHEDULE_K_TYPED_LINES)[number];

/*
 * Schedule L lines the partnership states. A line with a "less" line below it
 * (2a and 2b, 9a and 9b, 10a and 10b, 12a and 12b) states both; the net in
 * column (b) or (d) and lines 14 and 22 are computed.
 */
export const SCHEDULE_L_STATED_LINES = [
  "1",
  "2a",
  "2b",
  "3",
  "4",
  "5",
  "6",
  "7a",
  "7b",
  "8",
  "9a",
  "9b",
  "10a",
  "10b",
  "11",
  "12a",
  "12b",
  "13",
  "15",
  "16",
  "17",
  "18",
  "19a",
  "19b",
  "20",
  "21",
] as const;
export type ScheduleLStatedLine = (typeof SCHEDULE_L_STATED_LINES)[number];

/* Schedule M lines. */
export const SCHEDULE_M_LINES = ["1", "2a", "2b", "2c"] as const;
export type ScheduleMLine = (typeof SCHEDULE_M_LINES)[number];

/* Schedule N lines the partnership states; 9 and 19 are computed. */
export const SCHEDULE_N_STATED_LINES = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "20",
  "21",
] as const;
export type ScheduleNStatedLine = (typeof SCHEDULE_N_STATED_LINES)[number];

/* Schedule N columns: (a) the filer, (b) and (c) entities it controls or that control it, (d) other 10% U.S. partners. */
export const SCHEDULE_N_COLUMNS = ["a", "b", "c", "d"] as const;
export type ScheduleNColumn = (typeof SCHEDULE_N_COLUMNS)[number];

/* One item of an "(itemize)" line. */
export interface ItemizedAmount {
  description: string;
  amount: number;
}

/* A Schedule K line with a type: the type as printed, and the amount. */
export interface TypedAmount {
  type: string;
  amount: number;
}

/* Schedule M-1 inputs; lines 5, 8 and 9 are computed, line 1 is netIncomePerBooks. */
export interface BookReconciliation {
  /* Line 2: income on Schedule K, lines 1 to 11, not recorded on the books this year. */
  incomeNotOnBooks?: ItemizedAmount[];
  /* Line 3: guaranteed payments other than health insurance. */
  guaranteedPayments?: number;
  /* Line 4: expenses on the books not on Schedule K, lines 1 to 13d and 21: 4a, 4b, others. */
  bookDepreciation?: number;
  travelAndEntertainment?: number;
  otherBookExpenses?: ItemizedAmount[];
  /* Line 6: income on the books not on Schedule K, lines 1 to 11: 6a, others. */
  taxExemptInterest?: number;
  otherBookIncome?: ItemizedAmount[];
  /* Line 7: deductions on Schedule K, lines 1 to 13d and 21, not charged to book income: 7a, others. */
  taxDepreciation?: number;
  otherReturnDeductions?: ItemizedAmount[];
}

/* Schedule M-2 inputs; line 3 is netIncomePerBooks, lines 5, 8 and 9 are computed. */
export interface CapitalAccounts {
  /* Line 1. */
  beginning: number;
  /* Lines 2a and 2b. */
  contributedCash?: number;
  contributedProperty?: number;
  /* Line 4. */
  otherIncreases?: ItemizedAmount[];
  /* Lines 6a and 6b. */
  distributedCash?: number;
  distributedProperty?: number;
  /* Line 7. */
  otherDecreases?: ItemizedAmount[];
}

/* A balance sheet's two columns: the beginning and the end of the tax year. */
export interface TwoBalanceSheets<Line extends string> {
  start?: Partial<Record<Line, number>>;
  end?: Partial<Record<Line, number>>;
}

export interface ForeignPartnershipStatementsFactValue {
  /* Schedule B. */
  incomeStatement?: Partial<Record<ScheduleBStatedLine, number>>;
  /* Schedule K: the amounts, the typed lines, and the line 16 box (Schedule K-2 attached). */
  distributiveShare?: {
    amounts?: Partial<Record<ScheduleKStatedLine, number>>;
    typed?: Partial<Record<ScheduleKTypedLine, TypedAmount>>;
    internationalItems?: boolean;
  };
  /*
   * The income or net gain of the partnership's Form 8825 on lines 2, 19 and
   * 20a: a part of "total receipts" for item H11 (irs-8865-inst-2025::sec::item-h11::b01).
   */
  rentalRealEstateReceipts?: number;
  /* Schedule L, columns (a) and (b) at the start, (c) and (d) at the end. A Category 1 filer states it. */
  balanceSheet?: TwoBalanceSheets<ScheduleLStatedLine>;
  /* Schedule M. */
  interestAllocation?: TwoBalanceSheets<ScheduleMLine>;
  /* Net income (loss) per books: Schedule M-1 line 1 and Schedule M-2 line 3. */
  netIncomePerBooks?: number;
  bookReconciliation?: BookReconciliation;
  capitalAccounts?: CapitalAccounts;
  /* Schedule N: each line's amounts by column. */
  relatedTransactions?: Partial<
    Record<ScheduleNStatedLine, Partial<Record<ScheduleNColumn, number>>>
  >;
}

export const FOREIGN_PARTNERSHIP_STATEMENTS_PART = "statements";

export function makeForeignPartnershipStatementsKey(slug: string): string {
  return makeForeignPartnershipPartKey(slug, FOREIGN_PARTNERSHIP_STATEMENTS_PART);
}

/* The statements of one partnership, by its slug; undefined when none is recorded. */
export function foreignPartnershipStatementsOf(
  facts: ReadonlyArray<FactRow>,
  slug: string,
): ForeignPartnershipStatementsFactValue | undefined {
  const key = makeForeignPartnershipStatementsKey(slug);
  const row = facts.find((fact) => fact.key === key);
  const value = row?.value;
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as ForeignPartnershipStatementsFactValue)
    : undefined;
}
