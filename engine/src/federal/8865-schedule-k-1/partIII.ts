/*
 * Schedule K-1 (Form 8865) Part III: the partner's share, box by box, as the
 * K-1 fact holds it. "Complete boxes 1 through 21 for any direct interest
 * that the partner owns in the partnership" (irs-8865-inst-2025::sec::schedule-k-1::b01);
 * "In box 11 and boxes 13 through 21, identify each item by entering a code
 * in the column to the left of the dollar amount entry space"
 * (irs-8865-inst-2025::sec::item-a2::b02). Box 21 has no code column on the
 * 2025 face. The fact holds whole or cent amounts; the face takes whole dollars.
 */

import type { K1Box } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { fromK1, type Binding, type Value } from "./access.js";

/*
 * An item the K-1 reports only on an attached statement ("STMT"): "For items
 * that can't be reported as a single dollar amount, enter the code and an
 * asterisk (*) in the column to the left and enter 'STMT' in the right column"
 * (irs-8865-inst-2025::sec::item-a2::b02).
 */
const STATEMENT_ONLY = (where: string) =>
  `${where} is reported on an attached statement ("STMT"), which the engine does not write.`;

const MORE_ROWS = (box: string, count: number, capacity: number) =>
  `Box ${box} has ${count} coded items; the face has room for ${capacity}, and the rest go on an ` +
  "attached statement (irs-8865-inst-2025::sec::item-a2::b03), which the engine does not write.";

/*
 * Schedules K-2 and K-3 (Form 8865) stay named gaps (issue #1053, decision 2):
 * "Schedule K-3 (Form 8865) is an extension of Schedule K-1 (Form 8865)"
 * (irs-8865-inst-2025::sec::schedule-k-3::b01).
 */
const NO_SCHEDULE_K3 =
  "Box 16 says Schedule K-3 (Form 8865) is attached; the engine does not write Schedule K-3.";

const entriesOf = (boxes: K1Box[], box: string) => boxes.filter((entry) => entry.box === box);

/* A box with no codes: its amount, whole dollars. */
function plainBox(box: string): Binding {
  return fromK1((k1): Value => {
    const entries = entriesOf(k1.boxes, box);
    if (entries.length === 0) return undefined;
    if (entries.some((entry) => entry.amount === undefined)) {
      return unsupported(STATEMENT_ONLY(`Box ${box}`));
    }
    return roundDollars(sum(...entries.map((entry) => entry.amount)));
  });
}

/* One row of a coded box: its code, or its amount; more items than rows is a gap. */
function codedRow(box: string, index: number, capacity: number, part: "code" | "amount"): Binding {
  return fromK1((k1): Value => {
    const entries = entriesOf(k1.boxes, box);
    if (entries.length > capacity) return unsupported(MORE_ROWS(box, entries.length, capacity));
    const entry = entries[index];
    if (entry === undefined) return undefined;
    if (part === "code") return entry.code;
    if (entry.amount === undefined) {
      return unsupported(STATEMENT_ONLY(`Box ${box} code ${entry.code ?? ""}`.trim()));
    }
    return roundDollars(entry.amount);
  });
}

const PLAIN_BOXES = [
  "1",
  "2",
  "3",
  "4a",
  "4b",
  "4c",
  "5",
  "6a",
  "6b",
  "6c",
  "7",
  "8",
  "9a",
  "9b",
  "9c",
  "10",
  "12",
  "21",
];

/* The coded boxes and the rows the 2025 face has for each. */
const CODED_ROWS: ReadonlyArray<{ box: string; rows: number }> = [
  { box: "11", rows: 4 },
  { box: "13", rows: 4 },
  { box: "14", rows: 3 },
  { box: "15", rows: 4 },
  { box: "17", rows: 3 },
  { box: "18", rows: 3 },
  { box: "19", rows: 2 },
  { box: "20", rows: 6 },
];

const plainBindings = Object.fromEntries(
  PLAIN_BOXES.map((box) => [`0.part3.box_${box}`, plainBox(box)]),
);

const codedBindings = Object.fromEntries(
  CODED_ROWS.flatMap(({ box, rows }) =>
    Array.from({ length: rows }, (_, index) => [
      [`0.part3.box_${box}_row_${index + 1}_code`, codedRow(box, index, rows, "code")],
      [`0.part3.box_${box}_row_${index + 1}_amount`, codedRow(box, index, rows, "amount")],
    ]).flat(),
  ),
);

export const partIIIBindings: Record<string, Binding> = {
  ...plainBindings,
  ...codedBindings,
  "0.part3.box_16_k3_attached": fromK1((k1) =>
    k1.scheduleK3Attached === true ? unsupported(NO_SCHEDULE_K3) : undefined,
  ),
};
