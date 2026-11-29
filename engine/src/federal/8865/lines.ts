/*
 * Form 8865 arithmetic of Schedule B (the income statement), Schedule K (the
 * partners' distributive share items) and item H11 (the small partnership
 * test). Pure functions of amounts already in dollars (translate.ts). Each
 * stated amount rounds to the nearest dollar on its line, and a line the form
 * defines as arithmetic on other lines uses their rounded values. A total with
 * no amount under it prints blank.
 *
 * The instructions send Schedule B, K, L, M-1 and M-2 to the Instructions for
 * Form 1065 (irs-8865-inst-2025::sec::general-instructions::b01), which the
 * corpus does not hold; the arithmetic below is the face of the form
 * (irs-8865-face-2025::sec::face-page-3::b01–b03, face-page-4::b01).
 */

import type {
  ScheduleBStatedLine,
  ScheduleKStatedLine,
  ScheduleKTypedLine,
  TypedAmount,
} from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";

/* "less" on the face: blank when both are blank, else the first less the second. */
export function differenceOrBlank(
  from: number | undefined,
  less: number | undefined,
): number | undefined {
  return from === undefined && less === undefined ? undefined : sum(from) - sum(less);
}

export type ScheduleBLine = ScheduleBStatedLine | "1c" | "3" | "8" | "16c" | "21" | "22";
export type ScheduleBLines = Partial<Record<ScheduleBLine, number>>;

/* Each stated amount of a record, rounded to the dollar. */
export function roundedRecord<Line extends string>(
  stated: Partial<Record<Line, number>>,
): Partial<Record<Line, number>> {
  const entries = Object.entries(stated) as Array<[Line, number | undefined]>;
  return Object.fromEntries(
    entries.map(([line, amount]) => [line, roundDollars(amount)]),
  ) as Partial<Record<Line, number>>;
}

/* Schedule B, lines 1a to 22 (face-page-3::b01, ::b02). */
export function scheduleBLines(
  stated: Partial<Record<ScheduleBStatedLine, number>>,
): ScheduleBLines {
  const line = roundedRecord(stated);
  // 1c: 1a less 1b. 3: "Gross profit. Subtract line 2 from line 1c".
  const line1c = differenceOrBlank(line["1a"], line["1b"]);
  const line3 = differenceOrBlank(line1c, line["2"]);
  // 8: "Total income (loss). Combine lines 3 through 7".
  const line8 = sumOrBlank(line3, line["4"], line["5"], line["6"], line["7"]);
  // 16c: 16a less "depreciation reported elsewhere on return".
  const line16c = differenceOrBlank(line["16a"], line["16b"]);
  // 21: "Add the amounts shown in the far right column for lines 9 through 20".
  const deductionsBeforeDepreciation = sumOrBlank(
    line["9"],
    line["10"],
    line["11"],
    line["12"],
    line["13"],
    line["14"],
    line["15"],
  );
  const deductionsAfterDepreciation = sumOrBlank(line["17"], line["18"], line["19"], line["20"]);
  const line21 = sumOrBlank(deductionsBeforeDepreciation, line16c, deductionsAfterDepreciation);
  // 22: "Ordinary business income (loss) ... Subtract line 21 from line 8".
  const line22 = differenceOrBlank(line8, line21);
  return {
    ...line,
    "1c": line1c,
    "3": line3,
    "8": line8,
    "16c": line16c,
    "21": line21,
    "22": line22,
  };
}

export type ScheduleKLine = ScheduleKStatedLine | "1" | "3c" | "4c";
export interface ScheduleKLines {
  amounts: Partial<Record<ScheduleKLine, number>>;
  typed: Partial<Record<ScheduleKTypedLine, TypedAmount>>;
  /* Line 16: items of international tax relevance, Schedule K-2 attached. */
  internationalItems?: boolean;
}

/* Schedule K (face-page-3::b02, ::b03, face-page-4::b01). */
export function scheduleKLines(
  stated: Partial<Record<ScheduleKStatedLine, number>>,
  typed: Partial<Record<ScheduleKTypedLine, TypedAmount>>,
  scheduleBLine22: number | undefined,
  internationalItems?: boolean,
): ScheduleKLines {
  const line = roundedRecord(stated);
  // 3c: "Subtract line 3b from line 3a". 4c: "Total. Add line 4a and line 4b".
  const line3c = differenceOrBlank(line["3a"], line["3b"]);
  const line4c = sumOrBlank(line["4a"], line["4b"]);
  const typedEntries = Object.entries(typed) as Array<[ScheduleKTypedLine, TypedAmount]>;
  return {
    // 1: "Ordinary business income (loss) (Schedule B, line 22)".
    amounts: { ...line, "1": scheduleBLine22, "3c": line3c, "4c": line4c },
    internationalItems,
    typed: Object.fromEntries(
      typedEntries.map(([key, item]) => [
        key,
        { type: item.type, amount: roundDollars(item.amount) },
      ]),
    ),
  };
}

/* Item H11: "total receipts for the tax year were less than $250,000" (irs-8865-face-2025::sec::face-page-2::b01). */
export const SMALL_PARTNERSHIP_RECEIPTS = 250_000;
/* "the partnership's total assets at the end of the tax year was less than $1 million". */
export const SMALL_PARTNERSHIP_ASSETS = 1_000_000;

/* Income only: a line that holds a loss adds nothing to receipts. */
const incomeOnly = (amount: number | undefined): number =>
  amount !== undefined && amount > 0 ? amount : 0;

/*
 * "Total receipts" is "the sum of gross receipts or sales (Schedule B, line 1a);
 * all other income reported on Schedule B (lines 4 through 7); income reported
 * on Schedule K, lines 3a, 5, 6a, and 7; income or net gain reported on
 * Schedule K, lines 8, 9a, 10, and 11; and income or net gain reported on Form
 * 8825 ... lines 2, 19, and 20a" (irs-8865-inst-2025::sec::item-h11::b01).
 */
export function totalReceipts(
  scheduleB: ScheduleBLines,
  scheduleK: ScheduleKLines,
  rentalRealEstateReceipts: number | undefined,
): number {
  const { amounts } = scheduleK;
  const grossReceipts = incomeOnly(scheduleB["1a"]);
  const otherScheduleBIncome = sum(
    incomeOnly(scheduleB["4"]),
    incomeOnly(scheduleB["5"]),
    incomeOnly(scheduleB["6"]),
    incomeOnly(scheduleB["7"]),
  );
  const scheduleKIncome = sum(
    incomeOnly(amounts["3a"]),
    incomeOnly(amounts["5"]),
    incomeOnly(amounts["6a"]),
    incomeOnly(amounts["7"]),
  );
  const scheduleKGains = sum(
    incomeOnly(amounts["8"]),
    incomeOnly(amounts["9a"]),
    incomeOnly(amounts["10"]),
    incomeOnly(scheduleK.typed["11"]?.amount),
  );
  const rentalIncome = incomeOnly(roundDollars(rentalRealEstateReceipts));
  return sum(grossReceipts, otherScheduleBIncome, scheduleKIncome, scheduleKGains, rentalIncome);
}

/* Why item H11 has no answer: the second requirement needs a balance sheet the statements do not state. */
export const SMALL_PARTNERSHIP_UNKNOWN =
  "Item H11: total receipts are under $250,000, and the statements state no end-of-year " +
  "balance sheet, so the $1 million total assets test cannot be answered; state the balance sheet.";

/*
 * Item H11 "Yes": both requirements met (irs-8865-face-2025::sec::face-page-2::b01).
 * Receipts of $250,000 or more answer "No" on their own. Below that, the
 * answer needs the total assets at the end of the year; with no end-of-year
 * balance sheet stated (undefined) the answer is unknown, not "Yes".
 */
export function isSmallPartnership(
  receipts: number,
  totalAssetsAtEnd: number | undefined,
): boolean | undefined {
  if (receipts >= SMALL_PARTNERSHIP_RECEIPTS) return false;
  if (totalAssetsAtEnd === undefined) return undefined;
  return totalAssetsAtEnd < SMALL_PARTNERSHIP_ASSETS;
}
