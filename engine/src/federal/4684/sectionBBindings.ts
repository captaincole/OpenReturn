/* Form 4684 page 2, Section B: Part I of this copy (lines 19–28) and Part II (lines 29–39, copy 0 only). */

import type { BindingFn } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form4684FilingInfo } from "./filingInfo.js";
import type { PartIILines } from "./partII.js";
import {
  HOME_GAP,
  PART_I_SHEETS_GAP,
  type BusinessPropertyLines,
  type PartI,
  type PartIIRow,
} from "./sectionB.js";
import type { Form4684 } from "./types.js";

type Fn = BindingFn<Form4684, Form4684FilingInfo, keyof Form4684>;
type Value = number | string | undefined;
type Result = Value | Unsupported;

const LETTERS = ["a", "b", "c", "d"] as const;

const copyOf = (info: Form4684FilingInfo): number => info.form4684CopyIndex ?? 0;

/* This copy's Part I: Section C losses first, then the Section B casualties (resolveInfo.ts). */
const partIOf = (info: Form4684FilingInfo): PartI | undefined =>
  info.form4684SectionB?.partsI[copyOf(info)];

/* A Part I line; more than four properties stop every line of it. */
function partILine(pick: (part: PartI) => Result): Fn {
  return ((_: unknown, info: Form4684FilingInfo) => {
    const part = partIOf(info);
    if (part === undefined) return undefined;
    if (part.gap === PART_I_SHEETS_GAP) return unsupported(PART_I_SHEETS_GAP);
    return pick(part);
  }) as Fn;
}

/* Line 27 of a home used for business or rented out, and line 28 with it, are the home's gap. */
const homeGap = (part: PartI): Unsupported | undefined =>
  part.gap === HOME_GAP ? unsupported(HOME_GAP) : undefined;

const COLUMN_LINES: Array<[string, keyof BusinessPropertyLines]> = [
  ["20_cost_or_adjusted_basis", "line20"],
  ["21_insurance_or_other_reimbursement", "line21"],
  ["22_gain_from_casualty_or_theft", "line22"],
  ["23_fair_market_value_before", "line23"],
  ["24_fair_market_value_after", "line24"],
  ["25_decrease_in_fair_market_value", "line25"],
  ["26_smaller_of_line_20_or_25", "line26"],
  ["27_loss_less_reimbursement", "line27"],
];

function partIBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  LETTERS.forEach((letter, slot) => {
    out[`1.line.19_property_${letter}_description`] = partILine((part) => part.descriptions[slot]);
    for (const [line, key] of COLUMN_LINES) {
      out[`1.line.${line}_col_${letter}`] = partILine((part) => {
        const column = part.columns[slot];
        if (column === undefined) return undefined;
        if (key === "line27" && column.line27 !== undefined) return homeGap(part) ?? column.line27;
        return column[key];
      });
    }
  });
  out["1.line.28_casualty_or_theft_loss"] = partILine((part) => homeGap(part) ?? part.line28);
  return out;
}

/* A Part II line: copy 0 only; a gap in any Part I holds it, a wait blanks it. */
function partIILine(pick: (lines: PartIILines) => Value): Fn {
  return ((_: unknown, info: Form4684FilingInfo) => {
    const totals = info.form4684SectionB;
    if (totals === undefined || copyOf(info) !== 0) return undefined;
    if (totals.gap) return unsupported(totals.gap);
    return totals.partII && pick(totals.partII);
  }) as Fn;
}

const ROW_COLUMNS: Array<[string, (row: PartIIRow) => Value]> = [
  ["a_casualty_or_theft", (row) => row.description],
  ["b_i_business_loss", (row) => row.businessLoss],
  ["b_ii_income_producing_loss", (row) => row.incomeProducingLoss],
  ["c_gain", (row) => row.gain],
];

function rowBindings(line: "29" | "34", rows: (lines: PartIILines) => PartIIRow[]) {
  const out: Record<string, Fn> = {};
  for (const slot of [0, 1]) {
    for (const [column, pick] of ROW_COLUMNS) {
      out[`1.line.${line}_row${slot + 1}_col_${column}`] = partIILine((lines) => {
        const row = rows(lines)[slot];
        return row && pick(row);
      });
    }
  }
  return out;
}

/*
 * Line 33 is Form 4797 line 32's casualty part, only when recapture applies
 * (irs-4684-inst-2025::sec::line-33::b01); that case is the Part I's gap
 * (sectionB.ts RECAPTURE_GAP), so with Part II figured the line is blank.
 */
function partIITotalBindings(): Record<string, Fn> {
  return {
    "1.line.30_totals_col_b_i_business_loss": partIILine((lines) => lines.line30.businessLoss),
    "1.line.30_totals_col_b_ii_income_producing_loss": partIILine(
      (lines) => lines.line30.incomeProducingLoss,
    ),
    "1.line.30_totals_col_c_gain": partIILine((lines) => lines.line30.gain),
    "1.line.31_net_short_term_gain_or_loss": partIILine((lines) => lines.line31),
    "1.line.32_short_term_income_producing_loss": partIILine((lines) => lines.line32),
    "1.line.33_gains_from_form_4797": partIILine((lines) => lines.line33),
    "1.line.35_total_losses_col_b_i_business": partIILine((lines) => lines.line35.businessLoss),
    "1.line.35_total_losses_col_b_ii_income_producing": partIILine(
      (lines) => lines.line35.incomeProducingLoss,
    ),
    "1.line.36_total_gains": partIILine((lines) => lines.line36),
    "1.line.37_total_losses_line_35": partIILine((lines) => lines.line37),
    "1.line.38a_net_long_term_business_gain_or_loss": partIILine((lines) => lines.line38a),
    "1.line.38b_long_term_income_producing_loss": partIILine((lines) => lines.line38b),
    "1.line.39_net_long_term_gain": partIILine((lines) => lines.line39),
  };
}

/*
 * Page 2's header: "Do not enter name and identifying number if shown on other
 * side" (the form's page 2 header). Page 1, the other side, always shows them,
 * so both stay blank.
 */
const blankByRule: Fn = (() => undefined) as Fn;

export function sectionBBindings(): Record<string, Fn> {
  return {
    "1.header.taxpayer_name": blankByRule,
    "1.header.identifying_number": blankByRule,
    ...partIBindings(),
    ...rowBindings("29", (lines) => lines.line29),
    ...rowBindings("34", (lines) => lines.line34),
    ...partIITotalBindings(),
  };
}
