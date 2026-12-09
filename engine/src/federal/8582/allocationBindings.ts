/*
 * MANUAL EDIT: Parts VI–IX. Parts VI–VIII print allocation.ts's rows; Part IX
 * prints one activity on each copy (spec.ts). A part that is not needed stays
 * blank.
 */

import type { FormAccessor } from "../../defineForm.js";
import { sumOrBlank } from "../../money.js";
import type { PropertyColumn } from "../schedule-e/filingInfo.js";
import { passiveActivityRowLetter } from "../schedule-e/partII.js";
import { ROWS_PER_PART } from "./activities.js";
import {
  lossAllocation,
  type LossAllocation,
  type Part6Row,
  type Part7Row,
  type Part8Row,
  type Part9Activity,
} from "./allocation.js";
import type { Form8582FilingInfo } from "./filingInfo.js";
import { part9Totals, type Part9Block, type ReportingForm } from "./part9.js";
import type { Form8582 } from "./types.js";

type Fn = (f: FormAccessor<Form8582>, info: Form8582FilingInfo) => unknown;
type Cell<R> = readonly [suffix: string, value: (row: R) => number | string | undefined];

interface PartSpec<R> {
  prefix: string;
  rows: (allocation: LossAllocation) => R[] | undefined;
  columns: ReadonlyArray<Cell<R>>;
  totals: ReadonlyArray<Cell<R>>;
}

type Activity = { factKey: string; column?: PropertyColumn };

/*
 * The schedule that reports the activity's own loss. A rental's allowed loss is
 * on Schedule E line 22 (irs-8582-inst-2025::sec::how-to-report-allowed-losses::b03),
 * written as in the example for Part VI (irs-8582-inst-2025::sec::part-vi::b01). A
 * royalty has no line 22 (irs-1040se-inst-2025::sec::line-22::b01): its loss is on
 * line 21, and line 25 counts only the part Form 8582 allows. A K-1 activity's
 * allowed loss is in Schedule E Part II's passive loss column
 * (how-to-report-allowed-losses::b04), on the K-1's own line 28 row, written with
 * its letter as the example writes "Sch E, line 28A" (part-vi::b01); a row past D
 * has no letter.
 */
function scheduleLine(info: Form8582FilingInfo, activity: Activity): string | undefined {
  const { column } = activity;
  if (column === undefined) {
    return `Sch E, line 28${passiveActivityRowLetter(info, activity.factKey) ?? ""}`;
  }
  const property = info.rentalProperties?.find((entry) => entry.factKey === activity.factKey);
  if (!property) return undefined;
  return property.value.propertyType === "royalties" ? "Sch E, line 21" : "Sch E, line 22";
}

/*
 * Form 4797's allowed losses go "on the appropriate line ... (for example,
 * line 2 or line 10)" (how-to-report-allowed-losses::b05): Part I on line 2,
 * Part II on line 10.
 */
function lineOf(info: Form8582FilingInfo, activity: Activity, form: ReportingForm) {
  if (form === "form4797_part_i") return "Form 4797, line 2";
  if (form === "form4797_part_ii") return "Form 4797, line 10";
  return scheduleLine(info, activity);
}

/* Part VI or VII: one form's line, or Part IX when the loss is on two or more (QUESTIONS.md). */
function reportedOn(
  info: Form8582FilingInfo,
  activity: Activity & { lossForms?: ReportingForm[]; lossForm?: ReportingForm },
): string | undefined {
  const forms = activity.lossForms ?? [activity.lossForm ?? "schedule"];
  return forms.length > 1 ? "See Part IX" : lineOf(info, activity, forms[0]);
}

function partBindings<R extends Activity & { name: string }>(
  spec: PartSpec<R>,
): Record<string, Fn> {
  const rowsOf = (form: FormAccessor<Form8582>, info: Form8582FilingInfo) => {
    const allocation = lossAllocation((fieldId) => form[fieldId], info);
    return allocation ? spec.rows(allocation) : undefined;
  };
  const out: Record<string, Fn> = {};
  for (let rowNumber = 1; rowNumber <= ROWS_PER_PART; rowNumber++) {
    const row = (form: FormAccessor<Form8582>, info: Form8582FilingInfo) =>
      rowsOf(form, info)?.[rowNumber - 1];
    const key = `${spec.prefix}.row_${rowNumber}`;
    out[`${key}_name`] = (form, info) => row(form, info)?.name;
    out[`${key}_form_or_schedule`] = (form, info) => {
      const activity = row(form, info);
      return activity ? reportedOn(info, activity) : undefined;
    };
    for (const [suffix, value] of spec.columns) {
      out[`${key}_${suffix}`] = (form, info) => {
        const activity = row(form, info);
        return activity ? value(activity) : undefined;
      };
    }
  }
  for (const [suffix, value] of spec.totals) {
    out[`${spec.prefix}.total_${suffix}`] = (form, info) => {
      const rows = rowsOf(form, info);
      return rows ? sumOrBlank(...rows.map(value)) : undefined;
    };
  }
  return out;
}

/* irs-8582-inst-2025::sec::part-vi::b02–b04. */
const PART_6: PartSpec<Part6Row> = {
  prefix: "1.part6",
  rows: (allocation) => allocation.part6,
  columns: [
    ["col_a_loss", (row) => row.loss],
    ["col_b_ratio", (row) => row.ratio],
    ["col_c_special_allowance", (row) => row.allowance],
    ["col_d_subtract", (row) => row.remaining],
  ],
  totals: [
    ["col_a_loss", (row) => row.loss],
    ["col_c_special_allowance", (row) => row.allowance],
    ["col_d_subtract", (row) => row.remaining],
  ],
};

/* irs-8582-inst-2025::sec::part-vii-allocation-of-unallowed-losses::b01–b02. */
const PART_7: PartSpec<Part7Row> = {
  prefix: "1.part7",
  rows: (allocation) => allocation.part7,
  columns: [
    ["col_a_loss", (row) => row.loss],
    ["col_b_ratio", (row) => row.ratio],
    ["col_c_unallowed_loss", (row) => row.unallowed],
  ],
  totals: [
    ["col_a_loss", (row) => row.loss],
    ["col_c_unallowed_loss", (row) => row.unallowed],
  ],
};

/* irs-8582-inst-2025::sec::part-viii-allowed-losses::b01–b02; column (c) prints 0 when none is allowed. */
const PART_8: PartSpec<Part8Row> = {
  prefix: "1.part8",
  rows: (allocation) => allocation.part8,
  columns: [
    ["col_a_loss", (row) => row.loss],
    ["col_b_unallowed_loss", (row) => row.unallowed],
    ["col_c_allowed_loss", (row) => row.allowed],
  ],
  totals: [
    ["col_a_loss", (row) => row.loss],
    ["col_b_unallowed_loss", (row) => row.unallowed],
    ["col_c_allowed_loss", (row) => row.allowed],
  ],
};

/* Part IX prints three forms (its schedule and Form 4797's two parts are the most an activity has). */
const PART_9_BLOCKS = 3;

/* A block's cells: line 1b prints 0 when there is no income ("enter -0-", part-ix-activities-with-losses-reported-on-two::b02). */
const PART_9_CELLS: ReadonlyArray<readonly [string, (block: Part9Block) => number | string]> = [
  ["line_1a_col_a", (block) => block.line1a],
  ["line_1b_col_a", (block) => block.line1b],
  ["line_1c_col_b", (block) => block.difference],
  ["col_c", (block) => block.ratio],
  ["col_d", (block) => block.unallowed],
  ["col_e", (block) => block.allowed],
];

/*
 * "Use a separate copy of Part IX for each activity"
 * (part-ix-activities-with-losses-reported-on-two::b02): copy n prints the nth.
 * Blank when the copy has no activity: each activity of Part VII reports its
 * loss on one form, and Part VIII holds it (part-viii-allowed-losses::b01).
 */
function part9ActivityOf(form: FormAccessor<Form8582>, info: Form8582FilingInfo) {
  const allocation = lossAllocation((fieldId) => form[fieldId], info);
  return allocation?.part9?.[info.form8582CopyIndex ?? 0];
}

/* Part IX's fields: the name, three blocks and the totals of columns (b), (d) and (e). */
export function part9Bindings(): Record<string, Fn> {
  const withActivity =
    (value: (activity: Part9Activity, info: Form8582FilingInfo) => unknown): Fn =>
    (form, info) => {
      const activity = part9ActivityOf(form, info);
      return activity ? value(activity, info) : undefined;
    };
  const out: Record<string, Fn> = {
    "2.part9.activity_name": withActivity((activity) => activity.name),
    "2.part9.total_col_b": withActivity((activity) => part9Totals(activity.blocks).difference),
    "2.part9.total_col_d": withActivity((activity) => part9Totals(activity.blocks).unallowed),
    "2.part9.total_col_e": withActivity((activity) => part9Totals(activity.blocks).allowed),
  };
  for (let index = 0; index < PART_9_BLOCKS; index++) {
    const prefix = `2.part9.block_${index + 1}`;
    out[`${prefix}_form_or_schedule`] = withActivity((activity, info) => {
      const block = activity.blocks[index];
      return block && lineOf(info, activity, block.form);
    });
    for (const [suffix, value] of PART_9_CELLS) {
      out[`${prefix}_${suffix}`] = withActivity((activity) => {
        const block = activity.blocks[index];
        return block && value(block);
      });
    }
  }
  return out;
}

export function allocationBindings(): Record<string, Fn> {
  return {
    ...partBindings(PART_6),
    ...partBindings(PART_7),
    ...partBindings(PART_8),
    ...part9Bindings(),
  };
}
