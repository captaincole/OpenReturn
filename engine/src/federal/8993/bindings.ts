/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { printedRatio, type Form8993PartIII } from "./deduction.js";
import type { Form8993FilingInfo, Form8993Lines, Form8993Upstream } from "./filingInfo.js";
import type { ColumnRow, Form8993PartI, Form8993PartII } from "./lines.js";
import type { Form8993 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form8993]: BindingFn<Form8993, Form8993FilingInfo, K> }>;
type LineValue = number | string | Unsupported | undefined;
type Binding = (form: unknown, info: Form8993FilingInfo) => LineValue;

/* A line of the form: blank while the form waits for its fact (missingInputs names it). */
function formLine(pick: (lines: Form8993Lines) => LineValue): Binding {
  return (_, info) => (info.form8993 === undefined ? undefined : pick(info.form8993));
}

/*
 * A Part I or II line on an individual's return (decision 8993-3, resolveInfo.ts):
 * blank when the fact states none, unsupported when it states some.
 */
function corporatePart<P>(lines: Form8993Lines, part: P | undefined, pick: (part: P) => LineValue) {
  if (lines.corporatePartsUnsupported !== undefined)
    return unsupported(lines.corporatePartsUnsupported);
  return part === undefined ? undefined : pick(part);
}

const partI = (pick: (part: Form8993PartI) => number | undefined): Binding =>
  formLine((lines) => corporatePart(lines, lines.partI, pick));

const partII = (pick: (part: Form8993PartII) => number | undefined): Binding =>
  formLine((lines) => corporatePart(lines, lines.partII, pick));

const partIII = (pick: (part: Form8993PartIII) => number | string | undefined): Binding =>
  formLine((lines) => pick(lines.partIII));

const upstreamValue = (upstream: Form8993Upstream | undefined): LineValue | null => {
  if (upstream === undefined) return null;
  return upstream === "waits" ? undefined : upstream;
};

/* Part III lines that read Form 8992 Part II line 5: wait or show its gap when Form 8992 does. */
const partIIIGilti = (pick: (part: Form8993PartIII) => number | undefined): Binding =>
  formLine((lines) => {
    const held = upstreamValue(lines.giltiUpstream);
    return held !== null ? held : pick(lines.partIII);
  });

/* Lines 25–27: skipped when line 24 <= 0, otherwise propagate Form 8992 waiting/gap states. */
const partIIILimitation = (pick: (part: Form8993PartIII) => number | undefined): Binding =>
  formLine((lines) => {
    if (lines.partIII.line24 <= 0) return undefined;
    const held = upstreamValue(lines.giltiUpstream);
    return held !== null ? held : pick(lines.partIII);
  });

/* Line 29: propagates waiting/gap states from both Form 8992 (line 22) and Form 1118 (section 78). */
const partIIILine29: Binding = formLine((lines) => {
  const upstreams = [lines.giltiUpstream, lines.section78Upstream];
  const gap = upstreams.find(isUnsupported);
  if (gap !== undefined) return gap;
  if (upstreams.includes("waits")) return undefined;
  return lines.partIII.line29;
});

/* The rows of Part II that have columns (A) to (D), by the field id's line number. */
const COLUMN_ROWS = {
  "9a": (part: Form8993PartII) => part.line9a,
  "9b": (part: Form8993PartII) => part.line9b,
  "9c": (part: Form8993PartII) => part.line9c,
  "10a": (part: Form8993PartII) => part.line10a,
  "10b": (part: Form8993PartII) => part.line10b,
  "10c": (part: Form8993PartII) => part.line10c,
  "11": (part: Form8993PartII) => part.line11,
  "12": (part: Form8993PartII) => part.line12,
  "13": (part: Form8993PartII) => part.line13,
} as const;
const COLUMNS = ["a", "b", "c", "d"] as const satisfies ReadonlyArray<keyof ColumnRow>;

// MANUAL EDIT: Part II columns (A) to (D) (irs-8993-inst-2025::sec::part-ii::b01 to ::line-13::b01; lines.ts).
const COLUMN_BINDINGS: Record<string, Binding> = Object.fromEntries(
  Object.entries(COLUMN_ROWS).flatMap(([line, row]) =>
    COLUMNS.map((column) => [`0.part2.${line}_col_${column}`, partII((part) => row(part)[column])]),
  ),
);

const BINDINGS: Record<string, Binding> = {
  // MANUAL EDIT: Part I, lines 1 to 8 (::line-1::b01 to ::line-8::b01; lines.ts).
  "0.part1.1_gross_income": partI((part) => part.line1),
  "0.part1.2a_income_under_951a1": partI((part) => part.line2a),
  "0.part1.2b_income_under_951a": partI((part) => part.line2b),
  "0.part1.2c_financial_services_income": partI((part) => part.line2c),
  "0.part1.2d_cfc_dividends": partI((part) => part.line2d),
  "0.part1.2e_domestic_oil_gas_income": partI((part) => part.line2e),
  "0.part1.2f_foreign_branch_income": partI((part) => part.line2f),
  "0.part1.2g_intangible_property_disposition": partI((part) => part.line2g),
  "0.part1.2h_other_property_disposition": partI((part) => part.line2h),
  "0.part1.3_total_exclusions": partI((part) => part.line3),
  "0.part1.4_gross_dei": partI((part) => part.line4),
  "0.part1.5_allocable_deductions": partI((part) => part.line5),
  "0.part1.6_dei": partI((part) => part.line6),
  "0.part1.7a_dtir": partI((part) => part.line7a),
  "0.part1.7b_dtir_partnerships": partI((part) => part.line7b),
  "0.part1.7c_total_dtir": partI((part) => part.line7c),
  "0.part1.8_dii": partI((part) => part.line8),
  ...COLUMN_BINDINGS,
  // MANUAL EDIT: Part II, lines 14 to 19, column (D) only (::line-14::b01 to ::line-17::b01).
  "0.part2.14_col_d": partII((part) => part.line14),
  "0.part2.15_col_d": partII((part) => part.line15),
  "0.part2.16_col_d": partII((part) => part.line16),
  "0.part2.17_col_d": partII((part) => part.line17),
  "0.part2.18_col_d": partII((part) => part.line18),
  "0.part2.19_col_d": partII((part) => part.line19),
  // MANUAL EDIT: Part III (::line-20::b01 to ::line-29::b01; deduction.ts has line 20's DECISION).
  "0.part3.20_foreign_derived_ratio": partIII((part) =>
    part.line20 === undefined ? undefined : printedRatio(part.line20),
  ),
  "0.part3.21_fdii": partIII((part) => part.line21),
  "0.part3.22_gilti_inclusion": partIIIGilti((part) => part.line22),
  "0.part3.23_total_fdii_and_gilti": partIIIGilti((part) => part.line23),
  "0.part3.24_taxable_income": partIII((part) => part.line24),
  "0.part3.25_excess_over_taxable_income": partIIILimitation((part) => part.line25),
  "0.part3.26_fdii_reduction": partIIILimitation((part) => part.line26),
  "0.part3.27_gilti_reduction": partIIILimitation((part) => part.line27),
  "0.part3.28_fdii_deduction": partIII((part) => part.line28),
  "0.part3.29_gilti_deduction": partIIILine29,
};

export function register(): void {
  defineForm<Form8993, Form8993FilingInfo>("form-8993", {
    bindings: {
      ...(BINDINGS as Bindings),
      // MANUAL EDIT: the header names the return's filer; the identifying number is the SSN.
      "0.header.name_of_person_filing": (_, info) => namesOnReturn(info),
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
    },
    // The identifying-number widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
