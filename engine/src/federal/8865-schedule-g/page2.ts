/*
 * Schedule G (Form 8865) page 2: Part III (allocation percentages), Part IV
 * (items allocated to the U.S. transferor), Part V (additional information)
 * and Part VI (supplemental information). Lines 1 to 4 correspond to Part I's.
 */

import { SCHEDULE_G_ITEMS } from "../../facts/index.js";
import { unsupported } from "../../types.js";
import { fromLine, fromSchedule, yesNoBoxes, type Binding } from "./access.js";
import { FACE_LINES, PART_VI_ROWS, eventOccurred, percentText, type EventName } from "./lines.js";

/* Columns 1 to 4 of Parts III and IV: income, gain, deduction, loss. */
const ITEM_COLUMNS = SCHEDULE_G_ITEMS.map((item, index) => ({ item, column: index + 1 }));

/* Part III: "the percentage of income, gain, deduction, and loss allocated to the U.S. transferor, related domestic partners, and related foreign partners" (part-iii::b01). */
function partIIILine(index: number): Record<string, Binding> {
  const prefix = `1.part3.${index + 1}_col_`;
  return Object.fromEntries(
    ITEM_COLUMNS.flatMap(({ item, column }) => [
      [
        `${prefix}${column}a`,
        fromLine(index, (line) => percentText(line.shares[item].usTransferor)),
      ],
      [
        `${prefix}${column}b`,
        fromLine(index, (line) => percentText(line.shares[item].relatedDomesticPartners)),
      ],
      [
        `${prefix}${column}c`,
        fromLine(index, (line) => percentText(line.shares[item].relatedForeignPartners)),
      ],
    ]),
  );
}

/* Part IV: "the amount (both book and tax) of income, gain, deduction, and loss allocated to the U.S. transferor" (part-iv::b01). */
function partIVLine(index: number): Record<string, Binding> {
  const prefix = `1.part4.${index + 1}_col_`;
  return Object.fromEntries(
    ITEM_COLUMNS.flatMap(({ item, column }) => [
      [`${prefix}${column}a`, fromLine(index, (line) => line.allocated[item].book)],
      [`${prefix}${column}b`, fromLine(index, (line) => line.allocated[item].tax)],
    ]),
  );
}

/* Part V lines 1 to 5: "Yes" when the box of column 7 is checked for any property (note-schedule-o-transfer-of-property-to-a-foreign::b02). */
const EVENT_LINES: Array<[string, EventName]> = [
  ["1.part5.1_acceleration_event", "acceleration"],
  ["1.part5.2_termination_event", "termination"],
  ["1.part5.3_successor_event", "successor"],
  ["1.part5.4_tax_disposition", "taxDisposition"],
  ["1.part5.5_section_367_transfer", "section367Transfer"],
];

const partV: Record<string, Binding> = {
  ...Object.assign(
    {},
    ...EVENT_LINES.map(([prefix, name]) =>
      yesNoBoxes(prefix, (schedule) => eventOccurred(schedule.lines, name)),
    ),
  ),
  ...yesNoBoxes(
    "1.part5.6a_additional_721c_property",
    (schedule) => schedule.answers.additionalPropertyContributed,
  ),
  // Line 6b follows a 6a "Yes" ("complete line 6b").
  ...yesNoBoxes("1.part5.6b_gain_deferral_method", (schedule) =>
    schedule.answers.additionalPropertyContributed
      ? schedule.answers.additionalGainDeferral
      : undefined,
  ),
  ...yesNoBoxes("1.part5.7a_treaty_waiver_filed", (schedule) => schedule.answers.treatyWaiverFiled),
  // Line 7b follows a 7a "Yes" ("If 'Yes,' complete line 7b").
  ...yesNoBoxes("1.part5.7b_effectively_connected_income", (schedule) =>
    schedule.answers.treatyWaiverFiled
      ? schedule.answers.incomeRemainedEffectivelyConnected
      : undefined,
  ),
};

const NO_STATEMENT =
  "More than four section 721(c) properties: Parts I to IV need an attached statement " +
  "(irs-8865-inst-2025::sec::part-i::b01), which the engine does not write, and Part VI names it.";

/* Part VI (part-vi::b01): the attached statement's sentence first, then the stated lines. */
function partVIRow(index: number): Binding {
  return fromSchedule((schedule) => {
    if (index === 0 && schedule.statement !== undefined) return unsupported(NO_STATEMENT);
    return schedule.partVI[index];
  });
}

const faceLines = Array.from({ length: FACE_LINES }, (_, index) => index);

export const page2Bindings: Record<string, Binding> = {
  ...Object.assign({}, ...faceLines.map(partIIILine)),
  ...Object.assign({}, ...faceLines.map(partIVLine)),
  ...partV,
  ...Object.fromEntries(
    Array.from({ length: PART_VI_ROWS }, (_, index) => [
      `1.part6.row_${index + 1}_supplemental_information`,
      partVIRow(index),
    ]),
  ),
};
