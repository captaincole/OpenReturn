/*
 * FTB 3814, New Donated Fresh Fruits or Vegetables Credit. Part I lists the
 * 2025 donations, one row each (the columns are data, ROW_COLUMNS, with one
 * binding function). Part II lines 1 to 5 add the 15% credit, the
 * pass-through credits and last year's carryover (lines.ts, creditUsed.ts).
 * Line 6a is the credit Schedule P (540) Section A2 lets the return use. Line
 * 7 carries the rest forward, the part the tax could not use included. More
 * than 21 donations print on more copies; Part II prints on the first
 * (copies.ts).
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { ISODate, isoDate } from "../../../values.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { donationsOnCopy } from "./copies.js";
import {
  donationValues,
  freshFruitCarryover,
  freshFruitCreditOffered,
  freshFruitCreditUsed,
  freshFruitLines,
  passThroughCredits,
  type FreshFruitLines,
  type Info,
} from "./creditUsed.js";
import type { Form3814FilingInfo, FreshFruitDonationRow } from "./filingInfo.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  columnE,
  line2,
  line3,
  line7,
  partILine2,
  PRINTED_ROWS,
} from "./lines.js";
import type { Form3814 } from "./types.js";

type Form = FormAccessor<Form3814>;
type Bindings = Partial<{ [K in keyof Form3814]: BindingFn<Form3814, Form3814FilingInfo, K> }>;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const read = (form: Form) => (fieldId: string) => form[fieldId];

/*
 * Part I, columns (a) to (e): "Provide the date the qualified products were
 * donated, the type, the quantity, the county in which the products
 * originated, and the qualified value of the products"
 * (ca-3814-inst-2025::sec::specific-line-instructions::b01). Each column is
 * blank while its answer waits.
 */
const ROW_COLUMNS: ReadonlyArray<[string, (row: FreshFruitDonationRow) => unknown]> = [
  [
    "donation_date_col_a",
    (row) => (row.date === undefined ? undefined : ISODate.usSlash(isoDate(row.date))),
  ],
  ["product_type_col_b", (row) => row.productType],
  ["quantity_donated_col_c", (row) => row.quantity],
  ["county_location_col_d", (row) => row.county],
  [
    "qualified_value_col_e",
    (row) => (row.qualifiedValue === undefined ? undefined : columnE(row.qualifiedValue)),
  ],
];

/* The donations this copy of the form prints (copies.ts). */
const rowsOnCopy = (info: Form3814FilingInfo) =>
  donationsOnCopy(info.freshFruitDonations ?? [], info.form3814CopyIndex ?? 0);

const firstCopy = (info: Form3814FilingInfo) => (info.form3814CopyIndex ?? 0) === 0;

/* Rows 1 to 21 (a to u): this copy's donations in date order; a row past the last donation is blank. */
function partIRows(): Bindings {
  const bindings: Record<string, (form: Form, info: Form3814FilingInfo) => unknown> = {};
  for (let index = 0; index < PRINTED_ROWS; index += 1) {
    for (const [column, pick] of ROW_COLUMNS) {
      bindings[`0.part1.row${index + 1}_${column}`] = (_: Form, info: Form3814FilingInfo) => {
        const row = rowsOnCopy(info)[index];
        return row === undefined ? undefined : pick(row);
      };
    }
  }
  return bindings as Bindings;
}

/*
 * Part I line 2: "Add the amounts in column (e)" (the form), the rows of this
 * copy. With one copy it is Part II line 1; with more, Part II line 1 on the
 * first copy adds every row (copies.ts, QUESTIONS.md). Blank while a row's
 * value waits.
 */
function partITotal(_: Form, info: Form3814FilingInfo) {
  const values = rowsOnCopy(info).map((row) => row.qualifiedValue);
  if (values.some((value) => value === undefined)) return undefined;
  return partILine2(values as number[]);
}

/* Part II lines 1 to 5, or the wait or gap of all of them; on the first copy only. */
const lineOf =
  (pick: (lines: FreshFruitLines) => number) => (_: Form, info: Form3814FilingInfo) => {
    if (!firstCopy(info)) return undefined;
    const lines = freshFruitLines(info);
    return lines === undefined || isGap(lines) ? lines : pick(lines);
  };

/* Line 6a, or its gap; undefined while it waits. */
const claimed = (form: Form, info: Form3814FilingInfo) =>
  freshFruitCreditUsed(read(form), info as Info);

/*
 * Line 6c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation. Do not include credit limited by your tax"
 * (ca-3814-inst-2025::sec::line-6c::b01). With Form 540 line 35 at $5,000,000
 * or less the credits cannot reduce the net tax by more than $5,000,000, so
 * the limit disallows nothing and the line is 0; above it the credit is a gap
 * (creditUsed.ts).
 */
function refundable(form: Form, info: Form3814FilingInfo): number | Unsupported | undefined {
  const offered = freshFruitCreditOffered(read(form), info);
  return typeof offered === "number" ? 0 : offered;
}

/* A Part II line on the first copy only; a later copy leaves it blank. */
const onFirstCopy =
  <T>(bind: (form: Form, info: Form3814FilingInfo) => T) =>
  (form: Form, info: Form3814FilingInfo): T | undefined =>
    firstCopy(info) ? bind(form, info) : undefined;

const partII: Bindings = {
  // "Add the amounts in column (e). Enter total here and on Part II, line 1" (the form).
  "0.part1.2_total_qualified_value": partITotal,
  "0.part2.1_qualified_donation_value": onFirstCopy((_, info) => {
    const values = donationValues(info);
    return values === undefined ? undefined : partILine2(values);
  }),
  "0.part2.2_credit_at_15_percent": onFirstCopy((_, info) => {
    const values = donationValues(info);
    return values === undefined ? undefined : line2(partILine2(values));
  }),
  "0.part2.3_pass_through_credit": onFirstCopy((_, info) => {
    const credits = passThroughCredits(info);
    return credits === undefined ? undefined : line3(credits);
  }),
  "0.part2.4_credit_carryover_prior_year": onFirstCopy((_, info) => freshFruitCarryover(info)),
  "0.part2.5_total_available_credit": lineOf((lines) => lines.line5),
  "0.part2.6a_credit_claimed": onFirstCopy(claimed),
  // "If you are not a corporation, enter 0" (the form; ca-3814-inst-2025::sec::line-6b::b01).
  "0.part2.6b_total_credit_assigned": onFirstCopy(() => ASSIGNED_CREDIT_OF_AN_INDIVIDUAL),
  "0.part2.6c_credit_elected_refundable": onFirstCopy(refundable),
  // "Add lines 6a, 6b, and 6c, subtract the result from line 5" (the form; lines.ts, line7).
  "0.part2.7_credit_carryover_future_years": onFirstCopy((form, info) => {
    const lines = freshFruitLines(info);
    const used = claimed(form, info);
    const elected = refundable(form, info);
    if (isGap(lines)) return lines;
    if (isGap(used)) return used;
    if (isGap(elected)) return elected;
    if (lines === undefined || used === undefined || elected === undefined) return undefined;
    return line7(lines.line5, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
  }),
};

/*
 * The header: the names on the return and the taxpayer's number. An
 * individual files with an SSN or ITIN; the Secretary of State file number is
 * for an LLC or a corporation, so it is blank.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3814, Form3814FilingInfo>("form-3814", {
    bindings: withRdpPartnerGaps("form-3814", { ...header, ...partIRows(), ...partII }),
  });
}
