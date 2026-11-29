/*
 * Page 2 of Form 8858: Schedule C (income statement), Schedule C-1 (section
 * 987 gain or loss) and Schedule F (balance sheet). Schedule G is
 * scheduleGBindings.ts. The arithmetic is lines.ts; the columns and their
 * translation schedules.ts.
 */

import type { ForeignEntitySection987 } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { noBox, onCopy, yesBox, type Bindings, type LineFn, type Value } from "./copyField.js";
import type { BalanceSheetLines, IncomeStatementLines } from "./lines.js";

type IncomeLine = keyof IncomeStatementLines;

/* Schedule C's functional currency column, blank when only the dollar column prints. */
const functionalLine = (line: IncomeLine): LineFn =>
  onCopy((copy) => copy.scheduleC?.functional?.[line]);

/* Schedule C's U.S. dollar column: the translated lines, or the rate's gap. */
const dollarLine = (line: IncomeLine): LineFn =>
  onCopy((copy) => {
    const dollars = copy.scheduleC?.dollars;
    if (dollars === undefined) return undefined;
    return "gap" in dollars ? unsupported(dollars.gap) : dollars[line];
  });

const INCOME_LINES: IncomeLine[] = [
  "line1",
  "line2",
  "line3",
  "line4",
  "line5",
  "line6",
  "line7",
  "line8",
  "line9",
  "line10",
  "line11",
  "line12",
  "line13",
  "line14",
];

/* "1.sched_c.<n>_col_functional_currency" and "_col_us_dollars" for each line. */
const scheduleCColumns = Object.fromEntries(
  INCOME_LINES.flatMap((line) => {
    const number = line.slice("line".length);
    return [
      [`1.sched_c.${number}_col_functional_currency`, functionalLine(line)],
      [`1.sched_c.${number}_col_us_dollars`, dollarLine(line)],
    ];
  }),
) as Bindings;

const scheduleCBindings: Bindings = {
  // "If you choose to use the average exchange rate rather than the U.S. GAAP translation rules, check the box above line 1" (irs-8858-inst-2025::sec::schedule-c-income-statement::b01).
  "1.sched_c.average_exchange_rate_box": onCopy((copy) => yesBox(copy.scheduleC?.averageRateBox)),
  ...scheduleCColumns,
} as Bindings;

/* Schedule C-1, completed only when the entity's functional currency is not its owner's (scope.ts). */
const section987 = (pick: (answers: Partial<ForeignEntitySection987>) => Value): LineFn =>
  onCopy((copy) => (copy.parts.scheduleC1 ? pick(copy.entity.section987 ?? {}) : undefined));

/*
 * The stated answers of Schedule C-1 (schedule-c-1-section-987-gain-or::b01,
 * line-2b::b01, line-3b-2::b01, line-5-2::b01): the engine does not figure a
 * section 987 gain or loss, so each line prints what the owner figured.
 */
const scheduleC1Bindings: Bindings = {
  "1.sched_c1.1_col_a": section987((answers) => roundDollars(answers.remittances)),
  "1.sched_c1.1_col_b": section987((answers) =>
    roundDollars(answers.remittancesInRecipientCurrency),
  ),
  "1.sched_c1.2_col_b": section987((answers) => roundDollars(answers.gainLossRecognized)),
  "1.sched_c1.3_col_b": section987((answers) => roundDollars(answers.gainLossDeferred)),
  "1.sched_c1.4_yes": section987((answers) => yesBox(answers.allRemittancesToDirectOwner)),
  "1.sched_c1.4_no": section987((answers) => noBox(answers.allRemittancesToDirectOwner)),
  "1.sched_c1.5_yes": section987((answers) => yesBox(answers.changedMethod)),
  "1.sched_c1.5_no": section987((answers) => noBox(answers.changedMethod)),
} as Bindings;

type BalanceLine = keyof BalanceSheetLines;

/* Schedule F column (a), beginning of the period, or (b), its end (schedule-f-balance-sheet::b01). */
const balanceLine = (line: BalanceLine, column: "beginning" | "end"): LineFn =>
  onCopy((copy) => copy.scheduleF?.[column][line]);

const BALANCE_LINES: BalanceLine[] = ["line1", "line2", "line3", "line4", "line5", "line6"];

const scheduleFBindings = Object.fromEntries(
  BALANCE_LINES.flatMap((line) => {
    const number = line.slice("line".length);
    return [
      [`1.sched_f.${number}_col_a`, balanceLine(line, "beginning")],
      [`1.sched_f.${number}_col_b`, balanceLine(line, "end")],
    ];
  }),
) as Bindings;

export const pageTwoBindings: Bindings = {
  ...scheduleCBindings,
  ...scheduleC1Bindings,
  ...scheduleFBindings,
};
