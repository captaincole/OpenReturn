/*
 * Form 8082's pure rules (federal/8082/lines.ts): columns (b) to (e), the
 * copies, column (a)'s rows and Part III. No published example with numbers
 * exists for a notice of inconsistent treatment (the instructions' only
 * worked figures are the partnership's imputed underpayment), so these are
 * the stated rules and their limits.
 */

import { describe, expect, it } from "vitest";
import type { InconsistentItem, ParsedInconsistentTreatment } from "../../../../src/facts/index.js";
import {
  COLUMN_A_ROW_CHARACTERS,
  PART_III_ROWS,
  amountText,
  columnAOf,
  columnBOf,
  columnC,
  columnD,
  columnE,
  copyStartsOf,
  k1BoxAmount,
  partIIIParagraphs,
  partIIIText,
  statusExplanation,
  type NoticeLines,
} from "../../../../src/federal/8082/lines.js";

const K1 = {
  title: "Stedding Joinery, Inc. (S corporation K-1)",
  boxes: [
    { box: "1", amount: 18400.4 },
    { box: "4", amount: 610 },
    { box: "13", code: "A", amount: 900 },
    { box: "13", code: "A", amount: 100 },
    { box: "17", code: "V" },
  ],
};

const value = (fields: Partial<ParsedInconsistentTreatment> = {}): ParsedInconsistentTreatment => ({
  k1Key: "k1.s_corporation.stedding-joinery",
  k1Status: "received",
  items: [],
  otherExplanations: [],
  ...fields,
});

const notice = (fields: Partial<ParsedInconsistentTreatment> = {}): NoticeLines => ({
  value: value(fields),
  k1: K1,
  k1Waiting: false,
});

const item = (fields: Partial<InconsistentItem>): Partial<InconsistentItem> => ({
  description: "Box 1, ordinary business income",
  ...fields,
});

describe("Form 8082 copies (how-many-forms-to-complete::b01: four lines a form)", () => {
  it("one copy for up to four items, one more for each further four", () => {
    expect(copyStartsOf(0)).toEqual([0]);
    expect(copyStartsOf(4)).toEqual([0]);
    expect(copyStartsOf(5)).toEqual([0, 4]);
    expect(copyStartsOf(9)).toEqual([0, 4, 8]);
  });
});

describe("Form 8082 column (b) (lines-8-through-11-inconsistent-treatment::b02)", () => {
  it("checks the box the owner names on a schedule that arrived", () => {
    expect(columnBOf(notice(), item({ amountWrong: true }))).toEqual({
      amount: true,
      treatment: false,
    });
    expect(columnBOf(notice(), item({ treatmentWrong: true }))).toEqual({
      amount: false,
      treatment: true,
    });
  });

  it("checks both for an omitted item and for every item with no schedule or no return", () => {
    const both = { amount: true, treatment: true };
    expect(columnBOf(notice(), item({ omitted: true }))).toEqual(both);
    expect(columnBOf(notice({ k1Status: "not_received" }), item({}))).toEqual(both);
    expect(columnBOf(notice({ k1Status: "return_not_filed" }), item({}))).toEqual(both);
  });
});

describe("Form 8082 column (c) (::b03)", () => {
  it("is 0 with no schedule, no return, or an omitted item", () => {
    expect(columnC(notice({ k1Status: "not_received" }), item({ k1Box: { box: "1" } }))).toBe(0);
    expect(columnC(notice({ k1Status: "return_not_filed" }), item({ amountShown: 5 }))).toBe(0);
    expect(columnC(notice(), item({ omitted: true, amountShown: 5 }))).toBe(0);
  });

  it("reads the named K-1 box, rounded, and ignores a stated amount next to it", () => {
    expect(columnC(notice(), item({ k1Box: { box: "1" }, amountShown: 3 }))).toBe(18400);
    expect(columnC(notice(), item({ k1Box: { box: "4" } }))).toBe(610);
  });

  it("prints the stated amount, rounded, for an item that names no box", () => {
    expect(columnC(notice(), item({ amountShown: 1234.5 }))).toBe(1235);
    expect(columnC(notice(), item({}))).toBeUndefined();
  });

  it("waits while the named K-1 is not recorded", () => {
    const waiting = { ...notice(), k1: undefined, k1Waiting: true };
    expect(columnC(waiting, item({ k1Box: { box: "1" } }))).toBeUndefined();
  });

  it("is a gap for a box the K-1 does not print once with an amount", () => {
    for (const ref of [{ box: "2" }, { box: "13", code: "A" }, { box: "17", code: "V" }]) {
      expect(k1BoxAmount(K1, ref)).toMatchObject({ ok: false, unsupported: true });
    }
  });
});

describe("Form 8082 column (d) (::b03, ::b05)", () => {
  it("is blank when only Treatment of item is checked", () => {
    expect(columnD(notice(), item({ treatmentWrong: true, amountReported: 9 }))).toBeUndefined();
  });

  it("prints the stated amount on a schedule that arrived", () => {
    expect(columnD(notice(), item({ amountWrong: true, amountReported: 20000.49 }))).toBe(20000);
  });

  it("reads the K-1 fact's estimate when no schedule arrived", () => {
    const estimate = notice({ k1Status: "not_received" });
    expect(columnD(estimate, item({ k1Box: { box: "4" } }))).toBe(610);
  });

  it("is a gap with no K-1 fact: the return holds nothing for the entity", () => {
    const remic = notice({ k1Key: undefined, entityType: "remic" });
    expect(columnD(remic, item({ amountWrong: true, amountReported: 700 }))).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });
});

describe("Form 8082 column (e): column (d) less column (c) (::b05)", () => {
  it("is positive when (d) is more, negative when (c) is more, 0 when equal", () => {
    expect(columnE(18400, 20000)).toBe(1600);
    expect(columnE(18400, 15000)).toBe(-3400);
    expect(columnE(610, 610)).toBe(0);
  });

  it("(c) plus (e) is always (d)", () => {
    for (const [shown, reported] of [
      [0, 980],
      [5000, -250],
      [-1200, -800],
    ]) {
      expect(shown + (columnE(shown, reported) as number)).toBe(reported);
    }
  });

  it("is blank while (d) is blank and a gap while either is a gap", () => {
    const gap = { ok: false as const, unsupported: true as const, reason: "x" };
    expect(columnE(100, undefined)).toBeUndefined();
    expect(columnE(gap, 100)).toBe(gap);
    expect(columnE(100, gap)).toBe(gap);
  });

  it("prints a negative amount in parentheses", () => {
    expect(amountText(-3400)).toBe("(3,400)");
    expect(amountText(0)).toBe("0");
    expect(amountText(18400)).toBe("18,400");
  });
});

describe("Form 8082 column (a) and Part III", () => {
  const long =
    "Box 13 code A, cash contributions (60%), reported on the K-1 at the wrong amount because the corporation counted a pledge as paid";

  it("column (a) holds three rows; the rest continues in Part III", () => {
    const rows = columnAOf(item({ description: long }))!.split("\n");
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.length <= COLUMN_A_ROW_CHARACTERS)).toBe(true);
    const paragraphs = partIIIParagraphs(
      value({ items: [item({ description: long })] }),
      "s_corporation",
      0,
    );
    expect(paragraphs[0]).toMatch(/^Line 8, column \(a\), continued: /);
  });

  it("the status explanation is the instructions' text (part-iii-explanations::b01)", () => {
    expect(statusExplanation(value({ k1Status: "not_received" }), "s_corporation")).toBe(
      "Schedule K-1 not received.",
    );
    expect(statusExplanation(value({ k1Status: "not_received" }), "remic")).toBe(
      "Schedule Q not received.",
    );
    expect(statusExplanation(value({ k1Status: "return_not_filed" }), "bba_partnership")).toBe(
      "Partnership return not filed.",
    );
    expect(statusExplanation(value(), "trust")).toBeUndefined();
  });

  it("8082-F3: names the schedule not received: a foreign trust statement or Schedule K-3 too", () => {
    const missing = (documentsNotReceived: ParsedInconsistentTreatment["documentsNotReceived"]) =>
      value({ k1Key: undefined, k1Status: "not_received", documentsNotReceived });
    expect(statusExplanation(missing(["foreign_trust_statement"]), "trust")).toBe(
      "Foreign trust statement not received.",
    );
    expect(statusExplanation(missing(["schedule_k1", "schedule_k3"]), "bba_partnership")).toBe(
      "Schedule K-1 and Schedule K-3 not received.",
    );
    expect(
      statusExplanation(
        missing(["schedule_k1", "schedule_k3", "foreign_trust_statement"]),
        "trust",
      ),
    ).toBe("Schedule K-1, Schedule K-3, and foreign trust statement not received.");
    // A K-1 that arrived without its Schedule K-3.
    const k3Only = value({ documentsNotReceived: ["schedule_k3"] });
    expect(statusExplanation(k3Only, "s_corporation")).toBe("Schedule K-3 not received.");
  });

  it("each explanation follows its Part II item number; other explanations print on the first copy", () => {
    const notes = value({
      k1Status: "not_received",
      items: [item({ explanation: "From the books." }), item({}), item({})],
      otherExplanations: ["Capital percentage should be 12%."],
    });
    expect(partIIIParagraphs(notes, "s_corporation", 0)).toEqual([
      "Lines 8 through 10: Schedule K-1 not received.",
      "Line 8: From the books.",
      "Capital percentage should be 12%.",
    ]);
    expect(partIIIParagraphs(notes, "s_corporation", 4)).toEqual(["Schedule K-1 not received."]);
  });

  it("Part III is blank with nothing to say and a gap past its rows", () => {
    expect(partIIIText([])).toBeUndefined();
    const tooMany = Array.from({ length: PART_III_ROWS + 1 }, (_, row) => `Row ${row}.`);
    expect(partIIIText(tooMany)).toMatchObject({ ok: false, unsupported: true });
    expect(partIIIText(tooMany.slice(1))).toContain("Row 1.");
  });
});
