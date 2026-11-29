/* Form 5074 rules: Part II in partII.ts, the arithmetic in lines.ts. */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type { GuamCnmiTerritory, TerritoryListedAmount } from "../../facts/index.js";
import { formatDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form5074Column } from "./filingInfo.js";
import { line30, meetsAgiTest, type Form5074PartI, type Form5074PartIII } from "./lines.js";
import {
  PART_II_LINES,
  isGap,
  line29Amount,
  partOfReturnLine,
  type Amount,
  type ColumnLine,
  type Form5074Info,
  type ReturnAccessor,
} from "./partII.js";
import type { Form5074 } from "./types.js";

type Form5074Bindings = FormSpec<Form5074, Form5074Info>["bindings"];
type Binding = (form: ReturnAccessor, info: Form5074Info) => Amount;

const AGI_GAP =
  "The form files only with adjusted gross income of $50,000 or more (irs-5074-form-2025::sec::future-developments::b01), and Form 1040 line 11a has no amount the engine figures.";

const COLUMNS: ReadonlyArray<[GuamCnmiTerritory, string]> = [
  ["guam", "col_a"],
  ["cnmi", "col_b"],
];

const fromPartI =
  (key: keyof Form5074PartI): ColumnLine =>
  (_, info, territory) =>
    info.form5074?.[territory]?.partI[key];

/* A Part I line the return holds whole on one of its lines: both columns cannot be more than it. */
const partIOf = (key: keyof Form5074PartI, returnLine: string): ColumnLine =>
  partOfReturnLine((column: Form5074Column) => column.partI[key], returnLine);

/*
 * Lines 1 to 15 (irs-5074-form-2025::sec::face-part-i::b01), with the return
 * line that holds each amount whole. Lines 4, 6 to 8, 11, 12 and 15 have
 * none: a gain or a loss can be more than the net line, and the engine has no
 * Schedule 1 line 1 (QUESTIONS.md).
 */
const PART_I_LINES: ReadonlyArray<[string, ColumnLine]> = [
  ["1_wages", partIOf("line1", "form-1040.line.1z")],
  ["2_taxable_interest", partIOf("line2", "form-1040.line.2b")],
  ["3_ordinary_dividends", partIOf("line3", "form-1040.line.3b")],
  ["4_taxable_refunds", fromPartI("line4")],
  ["5_alimony_received", partIOf("line5", "schedule-1.0.line.2a")],
  ["6_business_income", fromPartI("line6")],
  ["7_capital_gain", fromPartI("line7")],
  ["8_other_gains", fromPartI("line8")],
  ["9_ira_distributions", partIOf("line9", "form-1040.line.4b")],
  ["10_pensions_annuities", partIOf("line10", "form-1040.line.5b")],
  ["11_rental_royalties", fromPartI("line11")],
  ["12_farm_income", fromPartI("line12")],
  ["13_unemployment_comp", partIOf("line13", "schedule-1.0.line.7")],
  ["14_social_security_benefits", partIOf("line14", "form-1040.line.6b")],
  ["15_other_income", fromPartI("line15")],
];

/* Line 16: "Total income. Add lines 1 through 15"; a gap on any line is a gap here. */
const line16: ColumnLine = (form, info, territory) => {
  const parts = PART_I_LINES.map(([, line]) => line(form, info, territory));
  const gap = parts.find(isGap);
  if (gap !== undefined) return gap;
  return info.form5074?.[territory]?.partI.line16;
};

/* Line 30: "Adjusted gross income. Subtract line 29 from line 16." */
const line30Amount: ColumnLine = (form, info, territory) => {
  if (info.form5074?.[territory] === undefined) return undefined;
  const income = line16(form, info, territory);
  const adjustments = line29Amount(form, info, territory);
  if (isGap(income)) return income;
  if (isGap(adjustments)) return adjustments;
  if (info.form5074?.[territory]?.waitsForSelfEmploymentIncome) return undefined;
  return line30(income, adjustments);
};

const fromPartIII =
  (key: keyof Form5074PartIII): ColumnLine =>
  (_, info, territory) =>
    info.form5074?.[territory]?.partIII[key];

const COLUMN_LINES: ReadonlyArray<[string, ColumnLine]> = [
  ...PART_I_LINES,
  ["16_total_income", line16],
  ...PART_II_LINES,
  ["29_total_adjustments", line29Amount],
  ["30_adjusted_gross_income", line30Amount],
  ["31_estimated_tax_payments", fromPartIII("line31")],
  ["32_civilian_withholding", fromPartIII("line32")],
  ["33_armed_forces_withholding", fromPartIII("line33")],
  ["34_other_withholding", fromPartIII("line34")],
  ["35_total_payments", fromPartIII("line35")],
];

/*
 * The AGI test, when the facts file the form: "You report adjusted gross
 * income (AGI) of $50,000 or more" (irs-5074-form-2025::sec::future-developments::b01).
 * Below it every amount line is 0, so the form leaves the return
 * (filesOnlyWithAmountOn); a blank line keeps it.
 */
function cell(territory: GuamCnmiTerritory, line: ColumnLine): Binding {
  return (form, info) => {
    if (info.form5074?.checksAgi === true) {
      const agi = form["form-1040.line.11a"];
      if (typeof agi !== "number") return unsupported(AGI_GAP);
      if (!meetsAgiTest(agi)) return 0;
    }
    return line(form, info, territory);
  };
}

const AMOUNT_FIELDS: string[] = COLUMN_LINES.flatMap(([stem]) =>
  COLUMNS.map(([, suffix]) => `0.line.${stem}_${suffix}`),
);

function columnBindings(): Record<string, Binding> {
  const bindings: Record<string, Binding> = {};
  for (const [stem, line] of COLUMN_LINES) {
    for (const [territory, suffix] of COLUMNS) {
      bindings[`0.line.${stem}_${suffix}`] = cell(territory, line);
    }
  }
  return bindings;
}

const listed = (items: TerritoryListedAmount[]) =>
  items.map((item) => `${item.description} ${formatDollars(item.amount)}`).join("; ");

/* Line 15: "List type and amount"; with both columns, each list names its territory. */
function otherIncomeType(info: Form5074Info): string | undefined {
  const guam = info.form5074?.guam?.amounts.otherIncome ?? [];
  const cnmi = info.form5074?.cnmi?.amounts.otherIncome ?? [];
  if (guam.length === 0 && cnmi.length === 0) return undefined;
  if (cnmi.length === 0) return listed(guam);
  if (guam.length === 0) return listed(cnmi);
  return `Guam: ${listed(guam)}; CNMI: ${listed(cnmi)}`;
}

export function register(): void {
  defineForm<Form5074, Form5074Info>("form-5074", {
    bindings: {
      // "Name(s) shown on Form 1040 or 1040-SR": both names on a joint return.
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      "0.line.15_other_income_type": (_, info) => otherIncomeType(info),
      // The column lines are built in a loop, so the record's keys are strings.
      ...(columnBindings() as Form5074Bindings),
    },
    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
    filesOnlyWithAmountOn: AMOUNT_FIELDS.map((id) => `form-5074.${id}`),
  });
}
