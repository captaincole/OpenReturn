/*
 * Source: 2025 Instructions for Form 8582 (irs-8582-inst-2025) and Publication
 * 925 (irs-pub-925-2025). Every expected value is worked by hand from the text:
 * - part-ix-activities-with-losses-reported-on-two::b02–b04, part-ix::b01: line 1c
 *   column (b) is line 1a less line 1b (not below 0); column (c) is each column
 *   (b) over its total; column (d) is Part VII column (c) times the ratio, 0 with
 *   a 0 column (b); column (e) is line 1a less column (d).
 * - part-ix-2::b01: the Example of Form 8949 transactions (ratios 0.25 and 0.75 of
 *   $3,130). The example keeps cents; the engine rounds (DECISIONS.md 8582-1).
 * - part-v-2::b01, part-vii::b01: the same example's Parts V and VII.
 * - part-iv-2::b01–b02: a Form 4797 gain or loss joins the activity's row.
 * - irs-pub-925-2025::sec::a-b-c-total::b01: Terry's activities A, B and C.
 */

import { describe, expect, it } from "vitest";
import {
  scheduleIncome,
  scheduleLoss,
  withOtherForms,
  type ActivityPart,
  type OtherFormAmount,
  type PassiveActivities,
  type PassiveActivity,
} from "../../../../src/federal/8582/activities.js";
import { allocateAllLosses } from "../../../../src/federal/8582/allocation.js";
import {
  lossEntriesOf,
  part9Blocks,
  part9Totals,
  type LossEntry,
} from "../../../../src/federal/8582/part9.js";
import type { PropertyColumn } from "../../../../src/federal/schedule-e/filingInfo.js";

type Amounts = Partial<Pick<PassiveActivity, "netIncome" | "netLoss" | "priorUnallowedLoss">>;

const row = (
  factKey: string,
  column: PropertyColumn,
  part: ActivityPart,
  amounts: Amounts,
  others: OtherFormAmount[] = [],
): PassiveActivity =>
  withOtherForms(
    {
      factKey,
      column,
      part,
      name: factKey,
      netIncome: amounts.netIncome ?? 0,
      netLoss: amounts.netLoss ?? 0,
      priorUnallowedLoss: amounts.priorUnallowedLoss ?? 0,
    },
    others,
  );

const parts = (...rows: PassiveActivity[]): PassiveActivities => ({
  part4: rows.filter((entry) => entry.part === "part4"),
  part5: rows.filter((entry) => entry.part === "part5"),
});

const partI = (net: number): OtherFormAmount => ({ form: "form4797_part_i", net });
const partII = (net: number): OtherFormAmount => ({ form: "form4797_part_ii", net });

describe("Form 8582 Part IX: the Example of Form 8949 transactions (part-ix-2::b01)", () => {
  /* Activity I: a $1,000 28% rate loss and a $3,000 non-28%-rate loss; Part VII column (c) $3,130. */
  const entries: LossEntry[] = [
    { form: "schedule", line1a: 1000, line1b: 0 },
    { form: "form4797_part_i", line1a: 3000, line1b: 0 },
  ];
  const blocks = part9Blocks(entries, 3130);

  it("ratios $1,000/$4,000 = 0.25 and $3,000/$4,000 = 0.75", () => {
    expect(blocks.map((block) => block.ratio)).toEqual(["0.25000", "0.75000"]);
  });

  it("unallowed $782.50 and $2,347.50, in whole dollars $783 and the remainder $2,347", () => {
    expect(blocks.map((block) => block.unallowed)).toEqual([783, 2347]);
  });

  it("allowed $217.50 and $652.50, in whole dollars $217 and $653: $870 in all", () => {
    expect(blocks.map((block) => block.allowed)).toEqual([217, 653]);
    expect(part9Totals(blocks)).toEqual({ difference: 4000, unallowed: 3130, allowed: 870 });
  });

  it("Parts V and VII: Activity I has an overall loss of $4,000 and an unallowed loss of $3,130", () => {
    // Activity II: $1,100 net income on one form, a $230 loss on another (part-v-2::b01).
    const activities = parts(
      row("I", "a", "part5", { netLoss: 3000, priorUnallowedLoss: 1000 }),
      row("II", "b", "part5", { netIncome: 1100, netLoss: 230 }),
    );
    const allocation = allocateAllLosses(activities, -3130, 0);
    expect(allocation?.part7).toEqual([
      { factKey: "I", column: "a", name: "I", loss: 4000, ratio: "1.00000", unallowed: 3130 },
    ]);
    // The total loss allowed for Activity I ($870).
    expect(allocation?.part8.map((entry) => entry.allowed)).toEqual([870]);
  });
});

describe("Form 8582 Part VII: Terry's three activities (irs-pub-925-2025 a-b-c-total::b01)", () => {
  it("A $21,000 × 9,000/25,000 = $7,560; B $21,000 × 16,000/25,000 = $13,440", () => {
    const activities = parts(
      row("A", "a", "part5", { netLoss: 9000 }),
      row("B", "b", "part5", { netLoss: 16000 }),
      row("C", "c", "part5", { netIncome: 4000 }),
    );
    const allocation = allocateAllLosses(activities, -21000, 0);
    expect(allocation?.part7.map((entry) => entry.unallowed)).toEqual([7560, 13440]);
    expect(allocation?.part8.map((entry) => entry.allowed)).toEqual([1440, 2560]);
    expect(allocation?.part9).toBeUndefined();
  });
});

describe("Form 8582 Parts IV and V: a Form 4797 amount joins the row (part-iv-2::b01–b02)", () => {
  it("a Schedule E profit of $5,000 and a Form 4797 gain of $2,000: $7,000 in column (a)", () => {
    const activity = row("A", "a", "part4", { netIncome: 5000 }, [partI(2000)]);
    expect([activity.netIncome, activity.netLoss]).toEqual([7000, 0]);
    expect([scheduleIncome(activity), scheduleLoss(activity)]).toEqual([5000, 0]);
  });

  it("$1,000 on Schedule E line 21 and a Form 4797 loss of $4,500: $1,000 in (a), $4,500 in (b)", () => {
    const activity = row("A", "a", "part4", { netIncome: 1000 }, [partI(-4500)]);
    expect([activity.netIncome, activity.netLoss]).toEqual([1000, 4500]);
    expect([scheduleIncome(activity), scheduleLoss(activity)]).toEqual([1000, 0]);
  });

  it("no Form 4797 amount leaves the row as it was", () => {
    const plain = row("A", "a", "part4", { netLoss: 3000 });
    expect(withOtherForms(plain, [])).toBe(plain);
    expect(plain).not.toHaveProperty("otherForms");
  });

  it("each part of Form 4797 on its own (DECISIONS.md 8582-2): a Part I gain and a Part II loss", () => {
    const activity = row("A", "a", "part5", { netLoss: 1000 }, [partI(2000), partII(-500)]);
    expect([activity.netIncome, activity.netLoss]).toEqual([2000, 1500]);
  });
});

describe("Form 8582 Part IX: the forms that report an activity's loss (lossEntriesOf)", () => {
  it("its schedule with the carried loss, then Form 4797 Part I and Part II", () => {
    const rows = [
      row("B", "b", "part5", { netLoss: 9000, priorUnallowedLoss: 3000 }, [
        partI(-1500),
        partII(-800),
      ]),
    ];
    expect(lossEntriesOf(rows)).toEqual([
      { form: "schedule", line1a: 12000, line1b: 0 },
      { form: "form4797_part_i", line1a: 1500, line1b: 0 },
      { form: "form4797_part_ii", line1a: 800, line1b: 0 },
    ]);
  });

  it("a schedule with income and a carried loss: line 1a the carried loss, line 1b the income", () => {
    const rows = [
      row("C", "c", "part5", { netIncome: 2000, priorUnallowedLoss: 1500 }, [partI(-3000)]),
    ];
    expect(lossEntriesOf(rows)).toEqual([
      { form: "schedule", line1a: 1500, line1b: 2000 },
      { form: "form4797_part_i", line1a: 3000, line1b: 0 },
    ]);
  });

  it("a form with a gain reports no loss: one entry, so Part VIII", () => {
    const rows = [row("A", "a", "part4", { netLoss: 4000 }, [partII(2000)])];
    expect(lossEntriesOf(rows)).toEqual([{ form: "schedule", line1a: 4000, line1b: 0 }]);
  });
});
