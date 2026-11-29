/*
 * MANUAL EDIT: written by hand. The rows of each part come from lines.ts
 * (form8997Lines); every binding reads FilingInfo.form8997.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { ISODate, isoDate, SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8997FilingInfo } from "./filingInfo.js";
import { ROWS_PRINTED, type Form8997Lines, type QofPart, type QofRow } from "./lines.js";
import type { Form8997 } from "./types.js";

type Fn = (form: unknown, info: Form8997FilingInfo) => unknown;
type Bindings = Partial<{ [K in keyof Form8997]: BindingFn<Form8997, Form8997FilingInfo, K> }>;

/* The field names of one part: its prefix, its date column and its amount columns. */
interface PartFields {
  prefix: string;
  part: (lines: Form8997Lines) => QofPart;
  date: string;
  shortTerm: string;
  longTerm: string;
  line2: string;
}

const HOLDINGS = {
  date: "date_acquired",
  shortTerm: "short_term_deferred_gain",
  longTerm: "long_term_deferred_gain",
  line2: "2_total_deferred_gain",
};

const PARTS: PartFields[] = [
  { prefix: "0.part1", part: (lines) => lines.partI, ...HOLDINGS },
  { prefix: "0.part2", part: (lines) => lines.partII, ...HOLDINGS },
  {
    prefix: "1.part3",
    part: (lines) => lines.partIII,
    date: "date_of_event",
    shortTerm: "short_term_gain_included",
    longTerm: "long_term_gain_included",
    line2: "2_total_gain_included",
  },
  { prefix: "1.part4", part: (lines) => lines.partIV, ...HOLDINGS },
];

/* A line of the form: unsupported with a gap, blank when the form does not file. */
const lineOf =
  (pick: (lines: Form8997Lines) => unknown): Fn =>
  (_, info) => {
    if (info.form8997Gap !== undefined) return unsupported(info.form8997Gap);
    return info.form8997 === undefined ? undefined : pick(info.form8997);
  };

const usDate = (date: string): string => ISODate.usSlash(isoDate(date));

/* Rows 1 to 5 of a part (face-part-i::b01 to face-part-iv::b01; part-i::b01 to part-iv::b01). */
function rowBindings(fields: PartFields): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (let rowNumber = 1; rowNumber <= ROWS_PRINTED; rowNumber++) {
    const key = `${fields.prefix}.row${rowNumber}`;
    const cell = (pick: (row: QofRow) => unknown) =>
      lineOf((lines) => {
        const row = fields.part(lines).rows[rowNumber - 1];
        return row === undefined ? undefined : pick(row);
      });
    out[`${key}_qof_ein`] = cell((row) => row.qofEin);
    out[`${key}_${fields.date}`] = cell((row) => usDate(row.date));
    out[`${key}_description`] = cell((row) => row.description);
    out[`${key}_special_gain_code`] = cell((row) => row.specialGainCode);
    out[`${key}_${fields.shortTerm}`] = cell((row) => row.shortTerm);
    out[`${key}_${fields.longTerm}`] = cell((row) => row.longTerm);
  }
  return out;
}

/* Lines 1 and 2 of a part, columns (e) and (f) (part-iv::b02). */
function totalBindings(fields: PartFields): Record<string, Fn> {
  const { prefix, part, line2 } = fields;
  return {
    [`${prefix}.1_continuation_totals_col_e`]: lineOf((lines) => part(lines).line1.shortTerm),
    [`${prefix}.1_continuation_totals_col_f`]: lineOf((lines) => part(lines).line1.longTerm),
    [`${prefix}.${line2}_col_e`]: lineOf((lines) => part(lines).line2.shortTerm),
    [`${prefix}.${line2}_col_f`]: lineOf((lines) => part(lines).line2.longTerm),
  };
}

/*
 * The treaty questions (part-ii::b02, b03): "A citizen or resident alien of the
 * United States who is required to file Form 1040 or 1040-SR is not a foreign
 * eligible taxpayer." The engine prepares Form 1040 only, so the answer is No,
 * and No skips the waiver question: both of its boxes stay blank.
 */
const filesForm = (info: Form8997FilingInfo) => info.mustFile?.["form-8997"]?.value === true;

function treatyBindings(): Record<string, Fn> {
  return {
    "0.part2.foreign_eligible_taxpayer_yes": () => undefined,
    "0.part2.foreign_eligible_taxpayer_no": (_, info) => (filesForm(info) ? true : undefined),
    "0.part2.waive_treaty_benefits_yes": () => undefined,
    "0.part2.waive_treaty_benefits_no": () => undefined,
  };
}

export function register(): void {
  const bindings: Record<string, Fn> = {
    "0.header.name": (_, info) => (filesForm(info) ? namesOnReturn(info) : undefined),
    // The TIN of an individual is the SSN (specific-instructions::b01).
    "0.header.tin": (_, info) => (filesForm(info) ? info.taxpayerSSN : undefined),
    ...PARTS.reduce((acc, fields) => ({ ...acc, ...rowBindings(fields) }), {}),
    ...PARTS.reduce((acc, fields) => ({ ...acc, ...totalBindings(fields) }), {}),
    ...treatyBindings(),
    // The Part III box (part-iii::b02): a disposition with no Form 1099-B from the fund or a third party.
    "1.part3.no_1099b_for_disposition": lineOf((lines) =>
      lines.dispositionWithout1099B ? true : undefined,
    ),
  };
  defineForm<Form8997, Form8997FilingInfo>("form-8997", {
    bindings: bindings as Bindings,
    // The TIN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.tin": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
