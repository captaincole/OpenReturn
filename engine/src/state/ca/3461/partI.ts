/*
 * FTB 3461 Part I: each line is a Schedule CA (540) line as column A minus
 * column B plus column C (the form), and line 8 is California's answer. Each
 * read is a number, null for a blank line, undefined while a line or an
 * answer waits, or the reason the engine cannot fill it. A gap in a column is
 * the line's gap: it is never taken as 0.
 */

import { valueOrGap } from "../../../defineForm.js";
import {
  line2Source,
  line3Source,
  line4Source,
  line5Source,
  line6Source,
  type Info as Form461Info,
} from "../../../federal/461/figures.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { isUnsupportedResult } from "../3801/context.js";
import { line3Column, line5Column, line6Column } from "../schedule-ca/answerLines.js";
import { LINE_7A_SUBTRACTIONS_GAP } from "../schedule-ca/capitalGain.js";
import type { ScheduleCaFilingInfo } from "../schedule-ca/filingInfo.js";
import {
  line4Column,
  NO_FORM_4797_ADDITIONS,
  NO_FORM_4797_SUBTRACTIONS,
} from "../schedule-ca/otherGains.js";
import type { Form3461Figures, Form3461FilingInfo } from "./filingInfo.js";
import type { CaPartIAmounts } from "./lines.js";

export type Info = Form3461FilingInfo & ScheduleCaFilingInfo & Form461Info;
export type Read = Record<string, unknown>;
/* A column: an amount, blank (undefined), or its gap. */
export type Column = number | Unsupported | undefined;
export type Amount = number | null | undefined | Unsupported;

const NO_SCHEDULE_D_GAP = `Schedule CA line 7a columns B and C: Schedule D (540) does not file, and the engine finds no California capital difference but models only some of them (${LINE_7A_SUBTRACTIONS_GAP}) The decision decisions.scope.must_file_schedule_d_ca = no states that California's capital gains are the federal ones, and leaves both columns blank.`;

/* Column A less column B plus column C; a gap in any column is the line's gap. */
function caAmount(columnA: number | null | undefined, columnB: Column, columnC: Column): Amount {
  if (isUnsupportedResult(columnB)) return columnB;
  if (isUnsupportedResult(columnC)) return columnC;
  if (columnA === undefined) return undefined;
  if (columnA === null && !columnB && !columnC) return null;
  return sum(columnA ?? 0) - (columnB ?? 0) + (columnC ?? 0);
}

/* Line 2: Schedule CA line 3; columns B and C are the California employee and FTB 3885A amounts. */
function line2(form: Read, info: Info): Amount {
  if (info.businessDepreciationAdjustment?.waits) return undefined;
  return caAmount(
    line2Source(form, info),
    line3Column(info, "subtraction"),
    line3Column(info, "addition"),
  );
}

/*
 * Schedule D (540) line 12a or 12b, as Schedule CA line 7a column B or C
 * takes it (schedule-ca/capitalGain.ts): the amount, its gap, 0 when line 10
 * and line 11 are known and equal on that side, undefined while one waits.
 */
function scheduleDColumn(form: Read, info: Info, line: "12a" | "12b"): Column {
  const read = valueOrGap(form, `schedule-d-ca.3.line.${line}`);
  if (typeof read === "number" || isUnsupportedResult(read)) return read;
  const line10 = numberOrBlank(form["schedule-d-ca.3.line.10"]);
  return line10 !== undefined && info.scheduleDCaFigures?.line11 !== undefined ? 0 : undefined;
}

/*
 * Schedule CA line 7a columns B and C; undefined while one waits. With
 * Schedule D (540), its lines 12a and 12b. Without it, 0 when line 7a has no
 * amount or the return states that California's capital gains are the
 * federal ones ("Generally, no adjustments are made on this line",
 * ca-540-sched-ca-inst-2025::sec::line-7a-capital-gain-or-loss::b01); they
 * wait while that decision is asked (resolveInfo.ts, capitalDifference);
 * else Schedule CA's own gap.
 */
function line7aColumns(
  form: Read,
  info: Info,
  columnA: number | null,
): [Column, Column] | undefined {
  if (info.mustFile?.["schedule-d-ca"]?.value === true) {
    const columns: [Column, Column] = [
      scheduleDColumn(form, info, "12a"),
      scheduleDColumn(form, info, "12b"),
    ];
    return columns.includes(undefined) ? undefined : columns;
  }
  if (columnA === null || info.form3461?.noCapitalDifference) return [0, 0];
  if (info.form3461?.capitalDifferenceAsked) return undefined;
  return [unsupported(NO_SCHEDULE_D_GAP), unsupported(NO_SCHEDULE_D_GAP)];
}

/* Line 3: Schedule CA line 7a (Form 1040 line 7a in column A). */
function line3(form: Read, info: Info): Amount {
  const columnA = line3Source(form, info);
  if (columnA === undefined) return undefined;
  const columns = line7aColumns(form, info, columnA);
  return columns && caAmount(columnA, ...columns);
}

/*
 * Line 4: Schedule CA line 4: Schedule 1 line 4 in column A (Form 4797 line
 * 18b, or Form 4684's ordinary amount; federal/461), Schedule D-1 lines 21a
 * and 21b in columns B and C (schedule-ca/otherGains.ts). Blank when nothing
 * sends an amount and Schedule D-1 does not file.
 */
function line4(form: Read, info: Info, figures: Form3461Figures): Amount {
  if (figures.federal.gaps.line4) return unsupported(figures.federal.gaps.line4);
  const columnA = line4Source(form, info);
  if (isUnsupportedResult(columnA)) return columnA;
  if (columnA === null && info.mustFile?.["schedule-d-1"]?.value !== true) return null;
  return caAmount(
    columnA,
    line4Column(info, "line21a", NO_FORM_4797_SUBTRACTIONS),
    line4Column(info, "line21b", NO_FORM_4797_ADDITIONS),
  );
}

/* Line 5 columns B and C: FTB 3801's or FTB 3885A's adjustment; undefined while one waits. */
export function line5Columns(form: Read, info: Info): [Column, Column] | undefined {
  if (info.mustFile?.["form-3801"]?.value !== true && info.rentalDepreciationAdjustment?.waits) {
    return undefined;
  }
  return [line5Column(form, info, "subtraction"), line5Column(form, info, "addition")];
}

/* Line 5: Schedule CA line 5 (Schedule 1 line 5 in column A). */
function line5(form: Read, info: Info, figures: Form3461Figures): Amount {
  if (figures.federal.gaps.line5) return unsupported(figures.federal.gaps.line5);
  const columns = line5Columns(form, info);
  return columns && caAmount(line5Source(form, info), ...columns);
}

/* Line 6: Schedule CA line 6 (Schedule 1 line 6 in column A; columns B and C, line6Column). */
function line6(form: Read, info: Info, figures: Form3461Figures): Amount {
  if (figures.federal.gaps.line6) return unsupported(figures.federal.gaps.line6);
  return caAmount(
    line6Source(form, info),
    line6Column(info, "subtraction"),
    line6Column(info, "addition"),
  );
}

/* Part I, line by line, in the form's order. Line 8 is California's answer (resolveInfo.ts). */
export function partIReads(form: Read, info: Info): Record<keyof CaPartIAmounts, Amount> {
  const figures = info.form3461;
  if (figures?.gap) {
    const gap = unsupported(figures.gap);
    return { line2: gap, line3: gap, line4: gap, line5: gap, line6: gap, line8: gap };
  }
  return {
    line2: line2(form, info),
    line3: line3(form, info),
    line4: figures ? line4(form, info, figures) : undefined,
    line5: figures ? line5(form, info, figures) : undefined,
    line6: figures ? line6(form, info, figures) : undefined,
    line8: figures?.otherBusinessIncome,
  };
}
