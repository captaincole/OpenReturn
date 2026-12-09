/*
 * FTB 3870, Election for Refundable Credit. Line 1 lists each credit the
 * $5,000,000 business credit limitation disallowed (rows.ts), line 2 adds
 * them and line 3 is 20% of line 2, paid in each of 2028 to 2032 (lines.ts).
 * No line of the 2025 return takes an amount from this form.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import type { Form3507FilingInfo } from "../3507/filingInfo.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Form3870FilingInfo } from "./filingInfo.js";
import { line2, line3 } from "./lines.js";
import { electedCreditRows, type ElectedCreditRow } from "./rows.js";
import type { Form3870 } from "./types.js";

type Info = Form3870FilingInfo & Form3507FilingInfo;
type Form = FormAccessor<Form3870>;
type Bindings = Partial<{ [K in keyof Form3870]: BindingFn<Form3870, Info, K> }>;

const ROW_LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"] as const;

const rowsOf = (form: Form, info: Info) => electedCreditRows((fieldId) => form[fieldId], info);

/*
 * One column of row `index`: the row's value, blank when the row is empty, the
 * gap of the rows, or undefined while they wait.
 */
const rowColumn =
  <T>(index: number, pick: (row: ElectedCreditRow) => T) =>
  (form: Form, info: Info): T | Unsupported | undefined => {
    const rows = rowsOf(form, info);
    if (!Array.isArray(rows)) return rows;
    return index < rows.length ? pick(rows[index]) : undefined;
  };

/*
 * Column (a): the credit's name; an assigned credit says so, because the
 * form lists it "separately" (ca-3870-inst-2025::sec::line-1::b01). Column
 * (b): its code. Column (c): the amount from the credit form.
 */
const nameOf = (row: ElectedCreditRow) => (row.assigned ? `${row.name} (assigned)` : row.name);

function rowBindings(letter: (typeof ROW_LETTERS)[number], index: number): Bindings {
  const key = (suffix: string) => `0.line.1${letter}_${suffix}`;
  return {
    [key("credit_name_col_a")]: rowColumn(index, nameOf),
    [key("credit_code_col_b")]: rowColumn(index, (row) => row.code),
    [key("refundable_credit_amount_col_c")]: rowColumn(index, (row) => row.amount),
  } as Bindings;
}

const line1: Bindings = Object.assign({}, ...ROW_LETTERS.map(rowBindings));

/* Line 2, or the rows' gap; undefined while they wait. */
function line2Of(form: Form, info: Info): number | Unsupported | undefined {
  const rows = rowsOf(form, info);
  if (!Array.isArray(rows)) return rows;
  return line2(rows.map((row) => row.amount));
}

const totals: Bindings = {
  "0.line.2_election_refundable_credit_amount": line2Of,
  "0.line.3_annual_refundable_credit_amount": (form, info) => {
    const total = line2Of(form, info);
    return typeof total === "number" ? line3(total) : total;
  },
};

/*
 * The header: "Enter the name of the individual or business and the social
 * security number (SSN), individual taxpayer identification number (ITIN)
 * ... as shown on your tax return" (ca-3870-inst-2025::sec::specific-line-instructions::b01).
 * An individual files with an SSN or ITIN; the Secretary of State file number
 * is for an LLC or a corporation, so it is blank.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3870, Info>("form-3870", {
    bindings: withRdpPartnerGaps("form-3870", { ...header, ...line1, ...totals }),
    filesOnlyWithAmountOn: "form-3870.0.line.2_election_refundable_credit_amount",
  });
}
