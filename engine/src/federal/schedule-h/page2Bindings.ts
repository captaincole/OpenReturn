/*
 * Schedule H page 2: Part II (FUTA tax), Part III (the total) and Part IV
 * (address and signature). Block ids are in irs-1040sh-inst-2025, or in the form
 * face, irs-1040sh-face-2025.
 */

import type { BindingFn } from "../../defineForm.js";
import { numberOrBlank, roundToPlaces } from "../../money.js";
import { unsupported } from "../../types.js";
import { ISODate, isoDate } from "../../values.js";
import type { ScheduleHFilingInfo } from "./filingInfo.js";
import { futaApplies } from "./lines.js";
import { LINE_17_ROWS, type Line17Row, type SectionA, type SectionB } from "./partII.js";
import { futaTax, line25, line26, partIIOf, type PartII } from "./partIII.js";
import type { ScheduleH } from "./types.js";

type Bindings = Partial<{
  [K in keyof ScheduleH]: BindingFn<ScheduleH, ScheduleHFilingInfo, K>;
}>;

const LINE_17_STATEMENT = unsupported(
  "Line 17 has two rows; a third state account or rate period goes on an attached statement in the same format (irs-1040sh-inst-2025::sec::line-17::b01), which the engine does not print. Lines 18 through 24 still count every row.",
);

const yes = (value: boolean | undefined) => value;
const no = (value: boolean | undefined) => (value === undefined ? undefined : !value);

const fromPartII =
  <T>(pick: (part: PartII) => T | undefined) =>
  (_: unknown, info: ScheduleHFilingInfo) => {
    const part = partIIOf(info);
    return part === undefined ? undefined : pick(part);
  };

/* Section A lines: blank when Section B applies ("skip Section A"). */
const fromSectionA = <T>(pick: (lines: SectionA) => T) =>
  fromPartII((part) => (part.sectionA === undefined ? undefined : pick(part.sectionA)));

/* Section B lines: blank when Section A applies ("skip Section B", line 16). */
const fromSectionB = <T>(pick: (lines: SectionB) => T | undefined) =>
  fromPartII((part) => (part.sectionB === undefined ? undefined : pick(part.sectionB)));

/* One column of a printed line 17 row; the statement case when there are more rows. */
const rowColumn = <T>(index: number, pick: (row: Line17Row) => T | undefined) =>
  fromSectionB((lines) => {
    if (lines.rows.length > LINE_17_ROWS) return LINE_17_STATEMENT;
    const row = lines.rows[index];
    return row === undefined ? undefined : pick(row);
  });

const usDate = (date: string | undefined) =>
  date === undefined ? undefined : ISODate.usSlash(isoDate(date));

/* Column (d) as the instructions print a rate: "5.4%". */
const ratePercent = (rate: number | undefined) =>
  rate === undefined ? undefined : `${roundToPlaces(rate * 100, 3)}%`;

const line17Bindings = (row: "row1" | "row2", index: number): Bindings => ({
  [`1.line.17.${row}.state_name`]: rowColumn(index, (line) => line.state),
  [`1.line.17.${row}.taxable_wages`]: rowColumn(index, (line) => line.taxableWages),
  [`1.line.17.${row}.experience_period_from`]: rowColumn(index, (line) => usDate(line.periodFrom)),
  [`1.line.17.${row}.experience_period_to`]: rowColumn(index, (line) => usDate(line.periodTo)),
  [`1.line.17.${row}.experience_rate`]: rowColumn(index, (line) => ratePercent(line.rate)),
  [`1.line.17.${row}.col_e_amount`]: rowColumn(index, (line) => line.colE),
  [`1.line.17.${row}.col_f_amount`]: rowColumn(index, (line) => line.colF),
  [`1.line.17.${row}.col_g_amount`]: rowColumn(index, (line) => line.colG),
  [`1.line.17.${row}.contributions_paid`]: rowColumn(index, (line) => line.contributions),
});

/*
 * Part IV: "Complete this part only if required. See the line 27 instructions"
 * (form face). Line 27 Yes: "Don't complete Part IV below"; a filer who files
 * no Form 1040 completes it (irs-1040sh-inst-2025::sec::line-27::b01). The
 * engine prepares Form 1040, so line 27 is Yes and Part IV stays blank.
 */
const partIVBlank = () => undefined;

/*
 * Paid preparer: "You must complete this part if you ... aren't attaching
 * Schedule H to Form 1040, 1040-SR, 1040-SS, 1040-NR, or 1041"
 * (irs-1040sh-inst-2025::sec::paid-preparers::b01). Attached to Form 1040: blank.
 */
const preparerBlank = () => undefined;

export const page2Bindings: Bindings = {
  "1.line.10_yes": fromPartII((part) => yes(part.line10)),
  "1.line.10_no": fromPartII((part) => no(part.line10)),
  "1.line.11_yes": fromPartII((part) => yes(part.line11)),
  "1.line.11_no": fromPartII((part) => no(part.line11)),
  "1.line.12_yes": fromPartII((part) => yes(part.line12)),
  "1.line.12_no": fromPartII((part) => no(part.line12)),
  "1.line.13_state_name": fromSectionA((lines) => lines.line13),
  "1.line.14": fromSectionA((lines) => lines.line14),
  "1.line.15": fromSectionA((lines) => lines.line15),
  "1.line.16": fromSectionA((lines) => lines.line16),
  ...line17Bindings("row1", 0),
  ...line17Bindings("row2", 1),
  // The widget sits in column (g), whatever its fieldId says (QUESTIONS.md): line-18::b01.
  "1.line.18.taxable_wages_total": fromSectionB((lines) => lines.line18g),
  "1.line.18.contributions_total": fromSectionB((lines) => lines.line18h),
  "1.line.19": fromSectionB((lines) => lines.line19),
  "1.line.20": fromSectionB((lines) => lines.line20),
  "1.line.21": fromSectionB((lines) => lines.line21),
  "1.line.22": fromSectionB((lines) => lines.line22),
  "1.line.23.late_contributions_credit_reduction": fromSectionB((lines) => lines.line23Box),
  "1.line.23": fromSectionB((lines) => lines.line23),
  "1.line.24": fromSectionB((lines) => lines.line24),
  "1.line.25": (form, info) => line25(info, numberOrBlank(form["0.line.8"])),
  "1.line.26": (form, info) => line26(futaTax(partIIOf(info)), form["1.line.25"]),
  // Line 27 asks "Are you required to file Form 1040?": the engine prepares one.
  "1.line.27_yes": (_, info) => (futaApplies(info) ? true : undefined),
  "1.line.27_no": (_, info) => (futaApplies(info) ? false : undefined),
  "1.header.employer_address": partIVBlank,
  "1.header.employer_apartment": partIVBlank,
  "1.header.employer_city": partIVBlank,
  "1.header.employer_state": partIVBlank,
  "1.header.employer_zip": partIVBlank,
  "1.signing.preparer_self_employed": preparerBlank,
  "1.signing.preparer_name": preparerBlank,
  "1.signing.preparer_ptin": preparerBlank,
  "1.signing.firm_name": preparerBlank,
  "1.signing.firm_ein": preparerBlank,
  "1.signing.firm_address": preparerBlank,
  "1.signing.firm_phone": preparerBlank,
};
