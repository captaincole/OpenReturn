/*
 * FTB 3805P Part I, lines 1 to 4, from the rows of the one person with early
 * distributions (earlyRows.ts). Lines 1 to 3 add the rows as Form 5329 does
 * (federal/5329/lines.ts); line 4 takes California's rates.
 */

import type { FormSpec } from "../../../defineForm.js";
import {
  excludedAmount,
  line1,
  line2,
  line2ExceptionNumber,
  line3,
  type EarlyDistributionRow,
} from "../../../federal/5329/lines.js";
import type { LineAmount } from "../../../lineAmount.js";
import { roundDollars, sum } from "../../../money.js";
import { unsupported } from "../../../types.js";
import type { Form3805pFilingInfo } from "./filingInfo.js";
import type { Form3805p } from "./types.js";

type Bindings = FormSpec<Form3805p, Form3805pFilingInfo>["bindings"];

/*
 * Line 4: "Multiply line 3 by 2½% (.025)"; a distribution "from a SIMPLE IRA
 * received within 2 years from the date you first participated in the plan"
 * takes 6% instead (ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b06).
 * Box 7 code S means exactly that case (the 1099-R code table), so the code is
 * the participation-date fact.
 */
const CA_EARLY_DISTRIBUTION_TAX_RATE = 0.025;
const CA_SIMPLE_IRA_EARLY_TAX_RATE = 0.06;

/* Line 4: 6% of the part of line 3 from code S rows (less what an exception covers), 2½% of the rest. */
export function californiaLine4(rows: readonly EarlyDistributionRow[]): number {
  const subject = line3(rows);
  const simpleRows = rows.filter((row) => row.simpleIraFirstTwoYears);
  const simple = Math.min(
    subject,
    sum(...simpleRows.map((row) => row.amountInIncome - excludedAmount(row))),
  );
  return roundDollars(
    simple * CA_SIMPLE_IRA_EARLY_TAX_RATE + (subject - simple) * CA_EARLY_DISTRIBUTION_TAX_RATE,
  );
}

/* The rows when lines 1–4 print; undefined when the part is blank, waits or is a gap. */
function rowsOf(info: Form3805pFilingInfo): EarlyDistributionRow[] | undefined {
  const part = info.earlyDistributionPart;
  return part?.status === "rows" && part.rows.length > 0 ? part.rows : undefined;
}

const gapOf = (info: Form3805pFilingInfo) => {
  const part = info.earlyDistributionPart;
  return part?.status === "gap" ? unsupported(part.reason) : undefined;
};

/* Lines 2–4 wait while a stated exception is unreadable or wrong for the plan (Cade asks again). */
function settledRowsOf(info: Form3805pFilingInfo): EarlyDistributionRow[] | undefined {
  const part = info.earlyDistributionPart;
  if (part?.status !== "rows" || part.invalidExceptionKeys.length > 0) return undefined;
  return rowsOf(info);
}

/*
 * Part I's tax for Form 540 line 63: 0 when no early distribution files the
 * part, the gap, blank while it waits, or line 4.
 */
export function partITax(info: Form3805pFilingInfo): LineAmount {
  const part = info.earlyDistributionPart;
  if (part === undefined) return 0;
  if (part.status === "gap") return unsupported(part.reason);
  if (part.status === "waits" || part.invalidExceptionKeys.length > 0) return undefined;
  return part.rows.length === 0 ? 0 : californiaLine4(part.rows);
}

export const partIBindings: Bindings = {
  /*
   * ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b01:
   * "the amount of early distributions included in income ... before you reached age 59½".
   */
  "0.part1.line_1_early_distributions_in_income": (_, info) => {
    const rows = rowsOf(info);
    return gapOf(info) ?? (rows ? line1(rows) : undefined);
  },
  /*
   * ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b01:
   * "Enter on line 2 the amount not subject to additional tax. In the box on
   * line 2, enter the applicable exception number (01 – 25) ... If more than
   * one exception applies, enter 99." Blank when no exception California
   * allows applies.
   */
  "0.part1.line_2_distributions_not_subject_to_tax": (_, info) => {
    const rows = settledRowsOf(info);
    if (!rows) return gapOf(info);
    return line2ExceptionNumber(rows) === undefined ? undefined : line2(rows);
  },
  "0.part1.line_2_exception_number": (_, info) => {
    const rows = settledRowsOf(info);
    return rows ? line2ExceptionNumber(rows) : gapOf(info);
  },
  /* ::b06: "Line 3 – Subtract ... line 2 from ... line 1". A blank line 2 (no exception) reads as zero. */
  "0.part1.line_3_amount_subject_to_additional_tax": (_, info) => {
    const rows = settledRowsOf(info);
    return rows ? line3(rows) : gapOf(info);
  },
  "0.part1.line_4_early_distribution_tax_due": (_, info) => {
    const rows = settledRowsOf(info);
    return rows ? californiaLine4(rows) : gapOf(info);
  },
};
