/*
 * Schedule J (Form 5471), one copy per separate category of each corporation
 * and a TOTAL one (copies.ts, spec.ts). The header comes from the
 * corporation's Form 5471; Part I and Part II are the stated lines and the
 * form's arithmetic (lines.ts). Amounts are in the corporation's functional
 * currency. Schedule J sends no amount to the filer's return.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { filerName, filerSsn } from "../5471/printed.js";
import { isScheduleJCode, type ScheduleJCopy } from "./copies.js";
import type { Form5471ScheduleJFilingInfo } from "./filingInfo.js";
import {
  AMOUNT_COLUMNS,
  PART_I_LINES,
  type PartIILines,
  type PrintedColumn,
  type ScheduleJLine,
} from "./lines.js";
import type { Form5471ScheduleJ } from "./types.js";

type Info = Form5471ScheduleJFilingInfo;
type Fn = BindingFn<Form5471ScheduleJ, Info, keyof Form5471ScheduleJ>;
type FormBindings = Partial<{
  [K in keyof Form5471ScheduleJ]: BindingFn<Form5471ScheduleJ, Info, K>;
}>;

const copyOf = (info: Info): ScheduleJCopy | undefined =>
  info.form5471ScheduleJ?.copies[info.form5471ScheduleJCopyIndex ?? 0];

/* A field of the copy being printed: blank with no copy. */
const onCopy =
  (pick: (copy: ScheduleJCopy, info: Info) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/*
 * Line a: the separate category code, or TOTAL. A code with no Schedule J
 * (foreign branch, section 951A) is a gap: "A separate Schedule J should not
 * be completed for the section 951A category" (::schedule-j::b02).
 */
function categoryCode(copy: ScheduleJCopy) {
  const code = copy.code;
  if (code === undefined || code === "TOTAL" || isScheduleJCode(code)) return code;
  return unsupported(
    `Schedule J line a: "${code}" is not a separate category with a Schedule J (PAS, GEN, 901j, RBT PAS, RBT GEN; irs-5471-inst-2025::sec::schedule-j::b02).`,
  );
}

/* The header: the filer, the corporation, line a and line b (irs-5471-inst-2025::sec::schedule-j::b01). */
const HEADER: Record<string, Fn> = {
  "0.header.filer_name": onCopy((copy, info) => filerName(copy.form5471, info)),
  "0.header.filer_identifying_number": onCopy((copy, info) => filerSsn(copy.form5471, info)),
  "0.header.foreign_corporation_name": onCopy((copy) => copy.form5471.fact.name),
  "0.header.foreign_corporation_ein": onCopy((copy) => copy.form5471.fact.ein),
  // "If applicable, use the reference ID number shown on Form 5471, page 1, item 1b(2)."
  "0.header.reference_id_number": onCopy((copy) => copy.form5471.fact.referenceId),
  "0.header.a_separate_category_code": onCopy(categoryCode),
  "0.header.b_sanctioned_country_code": onCopy((copy) => copy.sanctionedCountryCode),
  "0.part1.check_missing_shareholder_info": onCopy((copy) =>
    copy.missingShareholderInformation ? true : undefined,
  ),
};

/* Columns (a) to (e)(ii) print on page 1, (e)(iii) to (f) on page 2. */
const PAGE_ONE_COLUMNS: readonly PrintedColumn[] = AMOUNT_COLUMNS.slice(0, 6);
const PRINTED_COLUMNS: readonly PrintedColumn[] = [...AMOUNT_COLUMNS, "f"];

const partIFieldId = (line: ScheduleJLine, column: PrintedColumn) =>
  `${PAGE_ONE_COLUMNS.includes(column) ? 0 : 1}.part1.${line}_col_${column}`;

function partIBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const line of PART_I_LINES) {
    for (const column of PRINTED_COLUMNS) {
      out[partIFieldId(line, column)] = onCopy((copy) => copy.partI?.[line][column]);
    }
  }
  return out;
}

const PART_II: ReadonlyArray<[string, keyof PartIILines]> = [
  ["2.part2.1_balance_beginning_year", "line1"],
  ["2.part2.2_additions_future_recapture", "line2"],
  ["2.part2.3_subtractions_recaptured", "line3"],
  ["2.part2.4_balance_end_year", "line4"],
];

function partIIBindings(): Record<string, Fn> {
  const entries = PART_II.map(([fieldId, line]) => [
    fieldId,
    onCopy((copy) => copy.partII?.[line]),
  ]);
  return Object.fromEntries(entries) as Record<string, Fn>;
}

export function register(): void {
  defineForm<Form5471ScheduleJ, Info>("form-5471-schedule-j", {
    // Every key is a catalog field id; the rows are data (lines.ts) and one function each part.
    bindings: { ...HEADER, ...partIBindings(), ...partIIBindings() } as FormBindings,
  });
}
