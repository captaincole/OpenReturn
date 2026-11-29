/*
 * Schedule D (Form 1065) rules: each copy prints one partnership's stated
 * totals (resolveInfo.ts builds the copies; lines.ts holds the arithmetic).
 * Nothing here reaches the individual's own forms.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form1065ScheduleDFilingInfo } from "./filingInfo.js";
import type { PartIILines, PartILines, PartnershipScheduleD, TotalsRowLines } from "./lines.js";
import type { Form1065ScheduleD } from "./types.js";

type Value = string | number | boolean | Unsupported | undefined;
type Binding = (form: unknown, info: Form1065ScheduleDFilingInfo) => Value;
/* The totals rows are built by a helper, so the record's keys are strings. */
type Form1065ScheduleDBindings = FormSpec<
  Form1065ScheduleD,
  Form1065ScheduleDFilingInfo
>["bindings"];

/* This copy's partnership: the first copy is the first partnership's. */
const copyOf = (info: Form1065ScheduleDFilingInfo): PartnershipScheduleD | undefined =>
  info.form1065ScheduleDCopies?.[info.form1065ScheduleDCopyIndex ?? 0];

/* A field of this copy; with the form filed and no partnership totals, every field is a gap. */
function fromCopy(pick: (copy: PartnershipScheduleD) => Value): Binding {
  return (_, info) => {
    if (info.form1065ScheduleDGap) return unsupported(info.form1065ScheduleDGap);
    const copy = copyOf(info);
    return copy === undefined ? undefined : pick(copy);
  };
}

/* A Part I field; a stated amount that has no line makes every Part I field a gap. */
const partI = (pick: (lines: PartILines) => number | undefined): Binding =>
  fromCopy((copy) => (copy.partIGap ? unsupported(copy.partIGap) : pick(copy.partI)));

/* A Part II field, the same way. */
const partII = (pick: (lines: PartIILines) => number | undefined): Binding =>
  fromCopy((copy) => (copy.partIIGap ? unsupported(copy.partIIGap) : pick(copy.partII)));

/* Columns (d), (e), (g) and (h) of one totals row; column (g) only where the form has it. */
function rowBindings(
  prefix: string,
  part: (pick: (row: TotalsRowLines | undefined) => number | undefined) => Binding,
  withAdjustments: boolean,
): Record<string, Binding> {
  const columns: Record<string, Binding> = {
    [`${prefix}_col_d`]: part((row) => row?.proceeds),
    [`${prefix}_col_e`]: part((row) => row?.cost),
    [`${prefix}_col_h`]: part((row) => row?.gainOrLoss),
  };
  if (withAdjustments) columns[`${prefix}_col_g`] = part((row) => row?.adjustments);
  return columns;
}

const partIRow = (pick: (lines: PartILines) => TotalsRowLines | undefined) => {
  return (column: (row: TotalsRowLines | undefined) => number | undefined) =>
    partI((lines) => column(pick(lines)));
};
const partIIRow = (pick: (lines: PartIILines) => TotalsRowLines | undefined) => {
  return (column: (row: TotalsRowLines | undefined) => number | undefined) =>
    partII((lines) => column(pick(lines)));
};

const line1aRow = partIRow((lines) => lines.line1a);
const line1bRow = partIRow((lines) => lines.line1b);
const line2Row = partIRow((lines) => lines.line2);
const line3Row = partIRow((lines) => lines.line3);
const line8aRow = partIIRow((lines) => lines.line8a);
const line8bRow = partIIRow((lines) => lines.line8b);
const line9Row = partIIRow((lines) => lines.line9);
const line10Row = partIIRow((lines) => lines.line10);

export function register(): void {
  defineForm<Form1065ScheduleD, Form1065ScheduleDFilingInfo>("form-1065-schedule-d", {
    bindings: {
      // "Name of partnership", "Employer identification number" (irs-1065-schd-face-2025::sec::face-header::b01).
      "0.header.partnership_name": fromCopy((copy) => copy.partnershipName),
      "0.header.partnership_ein": fromCopy((copy) => copy.ein),
      // "Did the partnership dispose of any investment(s) in a qualified opportunity fund during the tax year?"
      "0.header.disposed_qof_investment_yes": fromCopy((copy) =>
        copy.disposedQofInvestment ? true : undefined,
      ),
      "0.header.disposed_qof_investment_no": fromCopy((copy) =>
        copy.disposedQofInvestment ? undefined : true,
      ),
      // Part I totals rows (rounding-off-to-whole-dollars::b02–b05); line 1a has no column (g).
      ...rowBindings("0.line.1a_short_term_basis_reported", line1aRow, false),
      ...rowBindings("0.line.1b_short_term_box_a_g", line1bRow, true),
      ...rowBindings("0.line.2_short_term_box_b_h", line2Row, true),
      ...rowBindings("0.line.3_short_term_box_c_i", line3Row, true),
      // Lines 4–6 (face-part-i::b01–b02; lines-6-and-13-capital-gains-losses-from::b01).
      "0.line.4_short_term_installment_sales": partI((lines) => lines.line4),
      "0.line.5_short_term_like_kind": partI((lines) => lines.line5),
      "0.line.6_short_term_other_partnerships": partI((lines) => lines.line6),
      // Line 7: "Combine lines 1a through 6 in column (h)" (face-part-i::b02).
      "0.line.7_net_short_term_gain_loss": partI((lines) => lines.line7),
      // Part II totals rows; line 8a has no column (g).
      ...rowBindings("0.line.8a_long_term_basis_reported", line8aRow, false),
      ...rowBindings("0.line.8b_long_term_box_d_j", line8bRow, true),
      ...rowBindings("0.line.9_long_term_box_e_k", line9Row, true),
      ...rowBindings("0.line.10_long_term_box_f_l", line10Row, true),
      // Lines 11–14 (face-part-ii; line-14-capital-gain-distributions::b01).
      "0.line.11_long_term_installment_sales": partII((lines) => lines.line11),
      "0.line.12_long_term_like_kind": partII((lines) => lines.line12),
      "0.line.13_long_term_other_partnerships": partII((lines) => lines.line13),
      "0.line.14_capital_gain_distributions": partII((lines) => lines.line14),
      // Line 15: "Combine lines 8a through 14 in column (h)" (face-part-ii::b02).
      "0.line.15_net_long_term_gain_loss": partII((lines) => lines.line15),
    } as Form1065ScheduleDBindings,
  });
}
