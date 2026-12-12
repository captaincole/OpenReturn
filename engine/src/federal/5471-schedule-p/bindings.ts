/*
 * Schedule P (Form 5471), one copy per separate category of each corporation
 * and a TOTAL copy (copies.ts). The header comes from the corporation's Form
 * 5471 fact; the parts print the lines of copies.ts, Part I on pages 1 and 2
 * and Part II on pages 3 and 4, columns (a) to (c) on the first page of a part
 * and (d) to (k) on the second.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { PTEP_GROUPS, type PtepGroup } from "../../facts/index.js";
import type { Unsupported } from "../../types.js";
import { filerName, filerSsn } from "../5471/printed.js";
import { codeGap, type PartGaps, type SchedulePCopy } from "./copies.js";
import type { Form5471SchedulePFilingInfo } from "./filingInfo.js";
import { SCHEDULE_P_LINES, totalColumn, type PartLines, type SchedulePLine } from "./lines.js";
import type { Form5471ScheduleP } from "./types.js";

type Info = Form5471SchedulePFilingInfo;
type Fn = BindingFn<Form5471ScheduleP, Info, keyof Form5471ScheduleP>;
type FormBindings = Partial<{
  [K in keyof Form5471ScheduleP]: BindingFn<Form5471ScheduleP, Info, K>;
}>;

const copyOf = (info: Info): SchedulePCopy | undefined =>
  info.form5471ScheduleP?.copies[info.form5471SchedulePCopyIndex ?? 0];

/* A field of the copy: blank with no copy. */
const fromCopy =
  (pick: (copy: SchedulePCopy, info: Info) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/*
 * The 901j code takes line b (irs-5471-inst-2025::sec::schedule-p::b05).
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-p-2): line b is filled
 * for code 901j only. Schedule P's instructions say "If code 901j is entered
 * on line a, enter on line b the country code for the sanctioned country"
 * (irs-5471-inst-2025::sec::schedule-p::b05). The Form 1118 instructions,
 * where the codes come from, say "If you enter code '901j' or one of the
 * 'RBT' codes in item a, also complete item b or item c using the country
 * codes" (irs-1118-inst-2025::sec::code-category-of-income::b01). The engine
 * follows Schedule P's own instructions and its line b label.
 */
const SANCTIONED_COUNTRY_CODE = "901j";

/*
 * The header: the filer, who is the U.S. shareholder on an individual's
 * return, and the corporation as its Form 5471 names it; "If applicable, use
 * the reference ID number shown on Form 5471, page 1, item 1b(2)"; lines a and
 * b (irs-5471-inst-2025::sec::schedule-p::b03 to b05).
 */
const headerBindings: Record<string, Fn> = {
  // An item H spouse's separate Schedule P names the spouse who files Form 5471 (copies.ts filedBy).
  "0.header.filer_name": fromCopy((copy, info) =>
    filerName(copy.filedBy ?? copy.corporation, info),
  ),
  "0.header.filer_identifying_number": fromCopy((copy, info) =>
    filerSsn(copy.filedBy ?? copy.corporation, info),
  ),
  "0.header.shareholder_name": (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return info.form5471ScheduleP?.withoutCopyGap as never;
    return (copy.itemHGap ??
      info.form5471ScheduleP?.withoutCopyGap ??
      filerName(copy.corporation, info)) as never;
  },
  "0.header.shareholder_identifying_number": (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return info.form5471ScheduleP?.withoutCopyGap as never;
    return (copy.itemHGap ??
      info.form5471ScheduleP?.withoutCopyGap ??
      filerSsn(copy.corporation, info)) as never;
  },
  "0.header.foreign_corporation_name": fromCopy((copy) => copy.corporation.fact.name),
  "0.header.foreign_corporation_ein": fromCopy((copy) => copy.corporation.fact.ein),
  "0.header.reference_id_number": fromCopy((copy) => copy.corporation.fact.referenceId),
  "0.header.a_separate_category_code": fromCopy((copy) => codeGap(copy.code) ?? copy.code),
  "0.header.b_sanctioned_country_code": fromCopy((copy) =>
    copy.code === SANCTIONED_COUNTRY_CODE ? copy.sanctionedCountry : undefined,
  ),
};

/* The first page of a part prints columns (a) to (c); the second prints (d) to (k). */
const FIRST_PAGE_GROUPS: readonly PtepGroup[] = ["a", "b", "c"];
const TOTAL_COLUMN = "k";
const BALANCE_AT_END: SchedulePLine = "12";

/*
 * Column (k), Total, adds the line's columns. Line 12 column (k) prints 0
 * when nothing else is stated: "When a schedule is required but all amounts
 * are zero, the schedule should still be filed with one or more zero amounts"
 * (irs-5471-inst-2025::sec::who-must-file::b01).
 */
function totalCell(
  part: PartLines,
  gaps: PartGaps | undefined,
  line: SchedulePLine,
): number | Unsupported | undefined {
  const lineGaps = gaps?.[line];
  if (lineGaps !== undefined) {
    if (lineGaps.k !== undefined) return lineGaps.k;
    for (const group of PTEP_GROUPS) {
      if (lineGaps[group] !== undefined) return lineGaps[group];
    }
  }
  const total = totalColumn(part[line]);
  return line === BALANCE_AT_END ? (total ?? 0) : total;
}

/* Every cell of one part: Part I on pages 0 and 1, Part II on pages 2 and 3. */
function partBindings(
  name: "part1" | "part2",
  firstPage: number,
  pick: (copy: SchedulePCopy) => PartLines | undefined,
  pickGaps: (copy: SchedulePCopy) => PartGaps | undefined,
): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const line of SCHEDULE_P_LINES) {
    for (const group of PTEP_GROUPS) {
      const page = FIRST_PAGE_GROUPS.includes(group) ? firstPage : firstPage + 1;
      out[`${page}.${name}.${line}_col_${group}`] = fromCopy((copy) => {
        const part = pick(copy);
        if (part === undefined) return undefined;
        return pickGaps(copy)?.[line]?.[group] ?? part[line][group];
      });
    }
    out[`${firstPage + 1}.${name}.${line}_col_${TOTAL_COLUMN}`] = fromCopy((copy) => {
      const part = pick(copy);
      return part === undefined ? undefined : totalCell(part, pickGaps(copy), line);
    });
  }
  return out;
}

export function register(): void {
  defineForm<Form5471ScheduleP, Form5471SchedulePFilingInfo>("form-5471-schedule-p", {
    // The keys are the catalog's; types.ts checks each name at compile time through FormBindings.
    bindings: {
      ...headerBindings,
      ...partBindings(
        "part1",
        0,
        (copy) => copy.partI,
        (copy) => copy.partIGaps,
      ),
      ...partBindings(
        "part2",
        2,
        (copy) => copy.partII,
        (copy) => copy.partIIGaps,
      ),
    } as FormBindings,
  });
}
