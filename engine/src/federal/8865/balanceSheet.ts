/*
 * Form 8865 Schedule L (balance sheets per books) and Schedule M (balance
 * sheets for interest allocation): pure functions of amounts in dollars
 * (translate.ts). Schedule L has two columns for each date: (a) and (c) hold a
 * gross amount and the amount taken off it, (b) and (d) the net and the other
 * lines (irs-8865-face-2025::sec::face-page-4::b02, face-page-5::b01).
 */

import type { ScheduleLStatedLine, ScheduleMLine, TwoBalanceSheets } from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import { differenceOrBlank, roundedRecord } from "./lines.js";

/* The lines with an amount in column (a) or (c). */
export type ScheduleLGrossLine = "2a" | "2b" | "9a" | "9b" | "10a" | "10b" | "12a" | "12b";

/* The lines with an amount in column (b) or (d); 2b, 9b, 10b and 12b hold the net there. */
export type ScheduleLNetLine =
  Exclude<ScheduleLStatedLine, "2a" | "9a" | "10a" | "12a"> | "14" | "22";

export interface BalanceSheetColumns {
  /* Column (a) or (c). */
  gross: Partial<Record<ScheduleLGrossLine, number>>;
  /* Column (b) or (d). */
  net: Partial<Record<ScheduleLNetLine, number>>;
}

/*
 * One date's balance sheet. The net of a line with a "Less" line below it is
 * the gross less the amount taken off: "Trade notes and accounts receivable",
 * "Less allowance for bad debts"; buildings less accumulated depreciation;
 * depletable assets less accumulated depletion; intangible assets less
 * accumulated amortization. Line 14 "Total assets" adds the net of lines 1 to
 * 13; line 22 "Total liabilities and capital" adds lines 15 to 21.
 */
export function balanceSheetColumns(
  stated: Partial<Record<ScheduleLStatedLine, number>>,
): BalanceSheetColumns {
  const line = roundedRecord(stated);
  const receivablesNet = differenceOrBlank(line["2a"], line["2b"]);
  const buildingsNet = differenceOrBlank(line["9a"], line["9b"]);
  const depletableNet = differenceOrBlank(line["10a"], line["10b"]);
  const intangiblesNet = differenceOrBlank(line["12a"], line["12b"]);
  const currentAssets = sumOrBlank(line["1"], receivablesNet, line["3"], line["4"], line["5"]);
  const otherAssets = sumOrBlank(line["6"], line["7a"], line["7b"], line["8"]);
  const longLivedAssets = sumOrBlank(
    buildingsNet,
    depletableNet,
    line["11"],
    intangiblesNet,
    line["13"],
  );
  const totalAssets = sumOrBlank(currentAssets, otherAssets, longLivedAssets);
  const liabilities = sumOrBlank(
    line["15"],
    line["16"],
    line["17"],
    line["18"],
    line["19a"],
    line["19b"],
    line["20"],
  );
  const totalLiabilitiesAndCapital = sumOrBlank(liabilities, line["21"]);
  return {
    gross: {
      "2a": line["2a"],
      "2b": line["2b"],
      "9a": line["9a"],
      "9b": line["9b"],
      "10a": line["10a"],
      "10b": line["10b"],
      "12a": line["12a"],
      "12b": line["12b"],
    },
    net: {
      ...line,
      "2b": receivablesNet,
      "9b": buildingsNet,
      "10b": depletableNet,
      "12b": intangiblesNet,
      "14": totalAssets,
      "22": totalLiabilitiesAndCapital,
    },
  };
}

export interface ScheduleLLines {
  start: BalanceSheetColumns;
  end: BalanceSheetColumns;
}

/* Schedule L at the beginning and the end of the tax year. */
export function scheduleLLines(
  stated: TwoBalanceSheets<ScheduleLStatedLine> | undefined,
): ScheduleLLines {
  return {
    start: balanceSheetColumns(stated?.start ?? {}),
    end: balanceSheetColumns(stated?.end ?? {}),
  };
}

export interface ScheduleMLines {
  start: Partial<Record<ScheduleMLine, number>>;
  end: Partial<Record<ScheduleMLine, number>>;
}

/* Schedule M: stated amounts only; the form adds no line (face-page-5::b01). */
export function scheduleMLines(
  stated: TwoBalanceSheets<ScheduleMLine> | undefined,
): ScheduleMLines {
  return { start: roundedRecord(stated?.start ?? {}), end: roundedRecord(stated?.end ?? {}) };
}
