/*
 * One printed Form 8865: one foreign partnership's facts, its filer's
 * categories, and every computed line, in dollars. The resolver builds one for
 * each partnership that files; the bindings read it.
 */

import {
  foreignPartnershipStatementsOf,
  type ForeignPartnershipFact,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipStatementsFactValue,
} from "../../facts/index.js";
import { roundDollars, sum, type UnitsPerDollar } from "../../money.js";
import {
  scheduleLLines,
  scheduleMLines,
  type ScheduleLLines,
  type ScheduleMLines,
} from "./balanceSheet.js";
import {
  categoriesFiled,
  needsStatements,
  schedulesCompleted,
  type FilerCategories,
  type SchedulesCompleted,
} from "./categories.js";
import {
  isSmallPartnership,
  scheduleBLines,
  scheduleKLines,
  totalReceipts,
  type ScheduleBLines,
  type ScheduleKLines,
} from "./lines.js";
import { ownK1WaitsOn } from "./ownK1.js";
import {
  scheduleM1Lines,
  scheduleM2Lines,
  type ScheduleM1Lines,
  type ScheduleM2Lines,
} from "./reconciliation.js";
import { scheduleNLines, type ScheduleNLines } from "./transactions.js";
import { inDollars, recordInDollars, translationFor } from "./translate.js";

type FactRow = { key: string; value: unknown; category: string };

/* The schedules computed from the partnership's statements fact. */
export interface Form8865Statements {
  scheduleB: ScheduleBLines;
  scheduleK: ScheduleKLines;
  scheduleL: ScheduleLLines;
  scheduleM: ScheduleMLines;
  scheduleM1: ScheduleM1Lines;
  scheduleM2?: ScheduleM2Lines;
  scheduleN: ScheduleNLines;
  /* Item H11: "Yes" leaves Schedules L, M-1 and M-2 blank; undefined when no balance sheet settles it. */
  smallPartnership: boolean | undefined;
  /* The statements state an end-of-year balance sheet (Schedule L). */
  balanceSheetStated: boolean;
}

export interface Form8865Copy {
  key: string;
  slug: string;
  partnership: ForeignPartnershipFactValue;
  /* Line A: the categories this form is filed under. */
  categories: FilerCategories;
  completes: SchedulesCompleted;
  /* G8b. */
  printedRate?: string;
  /* Why no amount translates (an unsupported currency, a fiscal year): every amount field is a gap. */
  amountGap?: string;
  /* The statements fact is needed and not recorded: its schedules wait (a pending input). */
  statementsWait: boolean;
  /* The key the filer's own Schedule K-1 waits on (ownK1.ts); absent when nothing waits. */
  k1WaitsOn?: string;
  /* Line C, in dollars. */
  liabilities: { nonrecourse?: number; qualifiedNonrecourse?: number; other?: number };
  /* H5's amount, in dollars. */
  section267ADisallowed: number | undefined;
  /* Schedule A-3 "Total ordinary income or loss", row by row, in dollars. */
  affiliatedIncome: Array<number | undefined>;
  statements?: Form8865Statements;
}

/* A partnership fact that does not have the answers every partnership states. */
export interface Form8865GapCopy {
  key: string;
  gap: string;
}

const typedInDollars = (
  typed: NonNullable<ForeignPartnershipStatementsFactValue["distributiveShare"]>["typed"],
  rate: UnitsPerDollar | undefined,
) =>
  Object.fromEntries(
    Object.entries(typed ?? {}).map(([line, item]) => [
      line,
      { type: item.type, amount: inDollars(item.amount, rate) ?? 0 },
    ]),
  );

const itemsInDollars = <T extends { amount: number }>(
  items: T[] | undefined,
  rate: UnitsPerDollar | undefined,
): T[] | undefined =>
  items?.map((item) => ({ ...item, amount: inDollars(item.amount, rate) ?? 0 }));

function reconciliationOf(
  statements: ForeignPartnershipStatementsFactValue,
  rate: UnitsPerDollar | undefined,
): { scheduleM1: ScheduleM1Lines; scheduleM2?: ScheduleM2Lines } {
  const books = statements.bookReconciliation ?? {};
  const netIncome = inDollars(statements.netIncomePerBooks, rate);
  const scheduleM1 = scheduleM1Lines(netIncome, {
    incomeNotOnBooks: itemsInDollars(books.incomeNotOnBooks, rate),
    guaranteedPayments: inDollars(books.guaranteedPayments, rate),
    bookDepreciation: inDollars(books.bookDepreciation, rate),
    travelAndEntertainment: inDollars(books.travelAndEntertainment, rate),
    otherBookExpenses: itemsInDollars(books.otherBookExpenses, rate),
    taxExemptInterest: inDollars(books.taxExemptInterest, rate),
    otherBookIncome: itemsInDollars(books.otherBookIncome, rate),
    taxDepreciation: inDollars(books.taxDepreciation, rate),
    otherReturnDeductions: itemsInDollars(books.otherReturnDeductions, rate),
  });
  const capital = statements.capitalAccounts;
  const scheduleM2 =
    capital === undefined
      ? undefined
      : scheduleM2Lines(netIncome, {
          beginning: inDollars(capital.beginning, rate) ?? 0,
          contributedCash: inDollars(capital.contributedCash, rate),
          contributedProperty: inDollars(capital.contributedProperty, rate),
          otherIncreases: itemsInDollars(capital.otherIncreases, rate),
          distributedCash: inDollars(capital.distributedCash, rate),
          distributedProperty: inDollars(capital.distributedProperty, rate),
          otherDecreases: itemsInDollars(capital.otherDecreases, rate),
        });
  return { scheduleM1, scheduleM2 };
}

/* Every schedule of the statements fact, in dollars. */
export function statementsInDollars(
  statements: ForeignPartnershipStatementsFactValue,
  rate: UnitsPerDollar | undefined,
  completes: SchedulesCompleted,
  translated = true,
): Form8865Statements {
  const share = statements.distributiveShare ?? {};
  const scheduleB = scheduleBLines(recordInDollars(statements.incomeStatement, rate));
  const scheduleK = scheduleKLines(
    recordInDollars(share.amounts, rate),
    typedInDollars(share.typed, rate),
    scheduleB["22"],
    share.internationalItems,
  );
  const balanceSheet = statements.balanceSheet;
  const balanceSheetStated = balanceSheet?.end !== undefined;
  const scheduleL = scheduleLLines({
    start: recordInDollars(balanceSheet?.start, rate),
    end: recordInDollars(balanceSheet?.end, rate),
  });
  const allocation = statements.interestAllocation;
  const scheduleM = scheduleMLines({
    start: recordInDollars(allocation?.start, rate),
    end: recordInDollars(allocation?.end, rate),
  });
  const receipts = totalReceipts(
    scheduleB,
    scheduleK,
    inDollars(statements.rentalRealEstateReceipts, rate),
  );
  return {
    scheduleB,
    scheduleK,
    scheduleL,
    scheduleM,
    ...reconciliationOf(statements, rate),
    scheduleN: scheduleNLines(statements.relatedTransactions, rate, completes.scheduleNColumnD),
    smallPartnership: translated
      ? isSmallPartnership(receipts, balanceSheetStated ? sum(scheduleL.end.net["14"]) : undefined)
      : undefined,
    balanceSheetStated,
  };
}

/* The copy of one partnership whose filer files (filesForm8865). */
export function form8865CopyOf(
  fact: ForeignPartnershipFact,
  facts: ReadonlyArray<FactRow>,
  taxYear: number,
): Form8865Copy {
  const partnership = fact.value;
  const categories = categoriesFiled(partnership);
  const completes = schedulesCompleted(partnership, categories);
  const translation = translationFor(partnership.functionalCurrency, partnership.taxYear, taxYear);
  const rate = translation.ok ? translation.rate : undefined;
  const statements = foreignPartnershipStatementsOf(facts, fact.slug);
  const liabilities = partnership.liabilities ?? {};
  const inWholeDollars = (amount: number | undefined) => roundDollars(inDollars(amount, rate));
  return {
    key: fact.key,
    slug: fact.slug,
    partnership,
    categories,
    completes,
    printedRate: translation.ok ? translation.printedRate : undefined,
    amountGap: translation.ok ? undefined : translation.gap,
    statementsWait: needsStatements(completes) && statements === undefined,
    k1WaitsOn: ownK1WaitsOn(fact, completes, facts),
    liabilities: {
      nonrecourse: inWholeDollars(liabilities.nonrecourse),
      qualifiedNonrecourse: inWholeDollars(liabilities.qualifiedNonrecourse),
      other: inWholeDollars(liabilities.other),
    },
    section267ADisallowed: inWholeDollars(partnership.section267ADisallowed),
    affiliatedIncome: (partnership.affiliatedPartnerships ?? []).map((row) =>
      inWholeDollars(row.ordinaryIncome),
    ),
    statements:
      needsStatements(completes) && statements !== undefined
        ? statementsInDollars(statements, rate, completes, translation.ok)
        : undefined,
  };
}
