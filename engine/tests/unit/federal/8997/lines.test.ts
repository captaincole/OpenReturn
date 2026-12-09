/*
 * Form 8997 lines from the published examples (the $75,000 section 1231
 * deferral of the Form 4797 and Form 8949 instructions) and limit tests that
 * need no source: totals equal their rows, the continuation sheet, the parts a
 * date puts an investment in, blank columns, and each fact the form refuses.
 */

import { describe, expect, it } from "vitest";
import type { QofEventValue, QofInvestmentFactValue } from "../../../../src/facts/index.js";
import {
  form8997Lines,
  qofInvestmentGap,
  ROWS_PRINTED,
  waitsForYearEnd,
  type QofInvestment,
} from "../../../../src/federal/8997/lines.js";

const investment = (
  slug: string,
  value: Partial<QofInvestmentFactValue> = {},
  yearEnd?: QofInvestment["yearEnd"],
): QofInvestment => ({
  key: `qof_investment.${slug}`,
  value: {
    qofEin: "00-0000001",
    dateAcquired: "2025-03-01",
    description: "100 shares",
    deferredGain: { longTerm: 10000 },
    heldAtYearEnd: true,
    ...value,
  },
  yearEnd,
});

const event = (value: Partial<QofEventValue> = {}): QofEventValue => ({
  date: "2025-09-01",
  description: "Sale of 100 shares",
  includedGain: { longTerm: 10000 },
  ...value,
});

describe("Form 8997, published examples", () => {
  /*
   * irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02: a
   * taxpayer realizes $300,000 of section 1231 gains and defers $75,000 by
   * investing it in a QOF within 180 days. irs-8949-inst-2025::sec::how-to-report-eligible-gains-from-section-1231::b01:
   * the Form 8949 code Z row removes the $75,000. Code B is "Form 4797 (section 1231)".
   */
  it("Form 4797 instructions: a $75,000 section 1231 deferral is Part II column (f), code B", () => {
    const lines = form8997Lines([
      investment("ex", { specialGainCode: "B", deferredGain: { longTerm: 75000 } }),
    ]);
    expect(lines.partII.rows[0]).toMatchObject({ specialGainCode: "B", longTerm: 75000 });
    expect(lines.partII.rows[0].shortTerm).toBeUndefined();
    expect(lines.partII.line2).toEqual({ shortTerm: undefined, longTerm: 75000 });
    // Its code O row cancels the code Z row on Form 8949; the amount goes on Form 4797 line 2.
    expect(lines.form8949.deferred).toEqual({ shortTerm: undefined, longTerm: undefined });
    expect(lines.section1231.deferred).toEqual({ shortTerm: undefined, longTerm: 75000 });
    expect(lines.partIV.line2.longTerm).toBe(75000);
    expect(lines.partI.rows).toEqual([]);
  });

  /*
   * irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b03: a
   * later disposal includes "the $75,000 of previously deferred and currently
   * recognizable section 1231 gains", the Form 8949 code Y amount.
   */
  it("Form 4797 instructions: the $75,000 inclusion is Part III column (f) and the code Y amount", () => {
    const lines = form8997Lines([
      investment("ex", {
        dateAcquired: "2021-04-01",
        specialGainCode: "B",
        deferredGain: { longTerm: 75000 },
        events: [
          event({ includedGain: { longTerm: 75000 }, disposition: { form1099BReceived: true } }),
        ],
        heldAtYearEnd: false,
      }),
    ]);
    expect(lines.partI.line2.longTerm).toBe(75000);
    expect(lines.partIII.rows[0]).toMatchObject({ specialGainCode: "B", longTerm: 75000 });
    expect(lines.partIII.line2.longTerm).toBe(75000);
    expect(lines.section1231.included.longTerm).toBe(75000);
    expect(lines.form8949.included.longTerm).toBeUndefined();
    expect(lines.partIV.rows).toEqual([]);
    expect(lines.disposed).toBe(true);
    expect(lines.dispositionWithout1099B).toBe(false);
  });
});

describe("Form 8997, which part a date puts an investment in", () => {
  it("December 31, 2024 is Part I; January 1, 2025 is Part II", () => {
    const lines = form8997Lines([
      investment("a", { dateAcquired: "2024-12-31" }),
      investment("b", { dateAcquired: "2025-01-01" }),
    ]);
    expect(lines.partI.rows.map((row) => row.date)).toEqual(["2024-12-31"]);
    expect(lines.partII.rows.map((row) => row.date)).toEqual(["2025-01-01"]);
    expect(lines.partIV.rows).toHaveLength(2);
  });

  /*
   * face-part-i::b01, "Deferrals Prior to Beginning of Tax Year"; face-part-ii::b01,
   * "Current Tax Year Capital Gains Deferred"; purpose-of-form::b02, the 180-day window.
   */
  it("a 2024 gain invested in February 2025 is a 2024 deferral: Part I, no code Z", () => {
    const lines = form8997Lines([
      investment("late", { dateAcquired: "2025-02-15", gainYear: 2024 }),
    ]);
    expect(lines.partII.rows).toEqual([]);
    expect(lines.partI.rows.map((row) => row.date)).toEqual(["2025-02-15"]);
    expect(lines.form8949.deferred).toEqual({ shortTerm: undefined, longTerm: undefined });
    expect(lines.partIV.line2.longTerm).toBe(10000);
  });

  it("a 2025 gain invested in January 2026 is a 2025 deferral: Part II and code Z", () => {
    const late = investment("next", {
      dateAcquired: "2026-01-20",
      gainYear: 2025,
      heldAtYearEnd: false,
    });
    expect(qofInvestmentGap(late)).toBeUndefined();
    const lines = form8997Lines([late]);
    expect(lines.partII.rows.map((row) => row.date)).toEqual(["2026-01-20"]);
    expect(lines.form8949.deferred.longTerm).toBe(10000);
  });

  it("a gain year after the tax year, or an investment outside the gain year and the next, is a gap", () => {
    expect(qofInvestmentGap(investment("a", { gainYear: 2026 }))).toContain("gain year");
    expect(
      qofInvestmentGap(investment("b", { dateAcquired: "2025-03-01", gainYear: 2023 })),
    ).toContain("180-day window");
  });

  it("an investment received in a noninclusion transfer (code F) defers none of the taxpayer's gain", () => {
    const lines = form8997Lines([investment("f", { specialGainCode: "F" })]);
    expect(lines.partII.line2.longTerm).toBe(10000);
    expect(lines.form8949.deferred).toEqual({ shortTerm: undefined, longTerm: undefined });
  });
});

describe("Form 8997, totals and the continuation sheet", () => {
  const seven = Array.from({ length: 7 }, (_, index) =>
    investment(`n${index}`, { deferredGain: { shortTerm: 100 * (index + 1), longTerm: 1000 } }),
  );

  it("line 1 adds the rows after the fifth; line 2 adds every row", () => {
    const { partII } = form8997Lines(seven);
    expect(partII.rows).toHaveLength(7);
    expect(ROWS_PRINTED).toBe(5);
    expect(partII.line1).toEqual({ shortTerm: 600 + 700, longTerm: 2000 });
    expect(partII.line2).toEqual({ shortTerm: 2800, longTerm: 7000 });
  });

  it("five rows or fewer leave line 1 blank, not 0", () => {
    const { partII } = form8997Lines(seven.slice(0, 5));
    expect(partII.line1).toEqual({ shortTerm: undefined, longTerm: undefined });
  });

  it("rows print whole dollars; the totals keep the cents and round once", () => {
    const { partII } = form8997Lines([
      investment("a", { deferredGain: { longTerm: 100.4 } }),
      investment("b", { deferredGain: { longTerm: 100.4 } }),
    ]);
    expect(partII.rows.map((row) => row.longTerm)).toEqual([100, 100]);
    expect(partII.line2.longTerm).toBe(201);
  });
});

describe("Form 8997 Part III, the events", () => {
  it("an exception leaves columns (d) to (f) blank and adds nothing", () => {
    const lines = form8997Lines([
      investment("x", {
        specialGainCode: "A",
        events: [event({ description: "Exception, see statement", includedGain: undefined })],
      }),
    ]);
    expect(lines.partIII.rows[0]).toMatchObject({ description: "Exception, see statement" });
    expect(lines.partIII.rows[0].specialGainCode).toBeUndefined();
    expect(lines.partIII.line2).toEqual({ shortTerm: undefined, longTerm: undefined });
    expect(lines.form8949.included.longTerm).toBeUndefined();
  });

  it("a basis adjustment is its own row with code H, in line 2 but not the code Y amount", () => {
    const lines = form8997Lines([
      investment("y", {
        dateAcquired: "2018-01-10",
        events: [
          event({
            includedGain: { longTerm: 8500 },
            basisAdjustment: { holdingPeriod: "7_year", amount: { longTerm: 1500 } },
          }),
        ],
      }),
    ]);
    expect(lines.partIII.rows.map((row) => [row.description, row.specialGainCode])).toEqual([
      ["Sale of 100 shares", undefined],
      ["Adjustment to basis 7-year", "H"],
    ]);
    expect(lines.partIII.line2.longTerm).toBe(10000);
    expect(lines.form8949.included.longTerm).toBe(8500);
  });

  it("a 5-year basis adjustment prints code G", () => {
    const lines = form8997Lines([
      investment("g", {
        dateAcquired: "2020-01-02",
        deferredGain: { shortTerm: 500, longTerm: 10000 },
        events: [
          event({ basisAdjustment: { holdingPeriod: "5_year", amount: { shortTerm: 50 } } }),
        ],
      }),
    ]);
    expect(lines.partIII.rows[1]).toMatchObject({
      description: "Adjustment to basis 5-year",
      specialGainCode: "G",
      shortTerm: 50,
    });
  });

  it("rows run in date order across investments", () => {
    const lines = form8997Lines([
      investment("late", { events: [event({ date: "2025-11-01" })] }),
      investment("early", { events: [event({ date: "2025-02-01" })] }),
    ]);
    expect(lines.partIII.rows.map((row) => row.date)).toEqual(["2025-02-01", "2025-11-01"]);
  });

  it("the box: a disposition without a Form 1099-B; a distribution is no disposition", () => {
    const gift = form8997Lines([
      investment("g", { events: [event({ disposition: { form1099BReceived: false } })] }),
    ]);
    expect([gift.disposed, gift.dispositionWithout1099B]).toEqual([true, true]);
    const distribution = form8997Lines([investment("d", { events: [event()] })]);
    expect([distribution.disposed, distribution.dispositionWithout1099B]).toEqual([false, false]);
  });
});

/*
 * 8997-F2. "If you disposed of a QOF investment during the tax year in a
 * transaction that was, in whole or in part, not an inclusion event ... Enter in
 * column (c) the taxpayer name, the TIN, and the date the QOF investment was
 * disposed of. Enter in column (d) special gain code 'F.'"
 * (irs-8997-form-2025::sec::part-i::b02, part-ii::b02).
 */
describe("Form 8997, a transfer to another taxpayer that is not an inclusion event", () => {
  const toTrust = event({
    date: "2025-11-01",
    description: "Exception, Regulations section 1.1400Z2(b)-1(c)(5)",
    includedGain: undefined,
    transferee: { name: "Quenneville Grantor Trust", tin: "00-0000777" },
    disposition: { form1099BReceived: false },
  });

  it("a 2025 deferral of $100,000 moved to a grantor trust: Part II prints the trust and code F, and code Z keeps the $100,000", () => {
    const lines = form8997Lines([
      investment("moved", {
        deferredGain: { longTerm: 100000 },
        events: [toTrust],
        heldAtYearEnd: false,
      }),
    ]);
    expect(lines.partII.rows[0]).toMatchObject({
      specialGainCode: "F",
      description: "100 shares; Quenneville Grantor Trust, TIN 00-0000777, 11/01/2025",
      longTerm: 100000,
    });
    expect(lines.form8949.deferred.longTerm).toBe(100000);
    expect(lines.partIII.rows[0].specialGainCode).toBeUndefined();
    expect(lines.partIV.rows).toEqual([]);
  });

  it("an earlier deferral moved in 2025 prints the trust and code F in Part I, not in Part IV", () => {
    const lines = form8997Lines([
      investment(
        "old",
        {
          dateAcquired: "2021-03-01",
          specialGainCode: "A",
          events: [toTrust],
          heldAtYearEnd: true,
        },
        { longTerm: 10000 },
      ),
    ]);
    expect(lines.partI.rows[0]).toMatchObject({
      specialGainCode: "F",
      description: "100 shares; Quenneville Grantor Trust, TIN 00-0000777, 11/01/2025",
    });
    expect(lines.partIV.rows[0]).toMatchObject({ specialGainCode: "A", description: "100 shares" });
  });

  it("refuses a transferee with no name or no TIN", () => {
    const value = { events: [{ ...toTrust, transferee: { name: "Trust", tin: " " } }] };
    expect(qofInvestmentGap(investment("bad", value))).toContain("transferee");
  });
});

describe("Form 8997 Part IV, the year end", () => {
  it("with no event the deferred gain carries over unchanged", () => {
    const { partIV } = form8997Lines([investment("a", { dateAcquired: "2020-01-01" })]);
    expect(partIV.rows[0].longTerm).toBe(10000);
  });

  it("after an event the stated year-end amount prints", () => {
    const held = investment(
      "b",
      { events: [event({ includedGain: { longTerm: 4000 } })] },
      {
        longTerm: 6000,
      },
    );
    expect(form8997Lines([held]).partIV.rows[0].longTerm).toBe(6000);
    expect(waitsForYearEnd(held)).toBe(false);
  });

  it("after an event with no stated amount the row and the totals wait", () => {
    const held = investment("c", { events: [event()] });
    const { partIV } = form8997Lines([held, investment("d")]);
    expect(waitsForYearEnd(held)).toBe(true);
    expect(partIV.rows[0]).toMatchObject({ waits: true, longTerm: undefined });
    expect(partIV.line2).toEqual({ shortTerm: undefined, longTerm: undefined });
  });

  it("an investment not held at the end has no row and waits for nothing", () => {
    const sold = investment("e", { events: [event()], heldAtYearEnd: false });
    expect(form8997Lines([sold]).partIV.rows).toEqual([]);
    expect(waitsForYearEnd(sold)).toBe(false);
  });

  it("a continuation of another fund's investment prints Formerly and that EIN", () => {
    const { partIV } = form8997Lines([investment("r", { formerQofEin: "00-0000009" })]);
    expect(partIV.rows[0].description).toBe("Formerly 00-0000009; 100 shares");
  });
});

describe("Form 8997, a fact the form cannot print", () => {
  const gapOf = (value: Partial<QofInvestmentFactValue>, yearEnd?: QofInvestment["yearEnd"]) =>
    qofInvestmentGap(investment("bad", value, yearEnd));

  it("a well-formed fact has no gap", () => {
    expect(gapOf({})).toBeUndefined();
  });

  it.each<[string, Partial<QofInvestmentFactValue>]>([
    ["a date after 2025", { dateAcquired: "2026-01-02" }],
    ["a date that is not YYYY-MM-DD", { dateAcquired: "03/01/2025" }],
    ["no EIN", { qofEin: "" }],
    ["no deferred gain", { deferredGain: {} }],
    ["a negative deferred gain", { deferredGain: { shortTerm: -5 } }],
    ["code G as an origin", { specialGainCode: "G" as never }],
    ["an event in 2024", { events: [event({ date: "2024-12-31" })] }],
    ["an included gain with no amount", { events: [event({ includedGain: {} })] }],
  ])("refuses %s", (_, value) => {
    expect(gapOf(value)).toContain("qof_investment.bad");
  });

  it("refuses a negative year-end amount", () => {
    expect(gapOf({}, { longTerm: -1 })).toBeDefined();
  });
});

/*
 * 8997-F4. The basis increases: "In the case of any investment held for at
 * least 5 years ... 10 percent of the amount of gain deferred"; "held by the
 * taxpayer for at least 7 years, in addition ... 5 percent"
 * (usc-26-2025::sec::s1400z-2::b-2-B), "limited to 10 percent and 5 percent,
 * respectively, of the remaining deferred gain" (cfr-26-2025::sec::s1.1400z2(b)-1::g-2).
 * The gain included is "limited to the amount deferred ... reduced by any
 * increase in the basis" (s1.1400z2(b)-1::e-5).
 */
describe("Form 8997, the 5-year and 7-year basis increases", () => {
  const sale = (included: number, holdingPeriod: "5_year" | "7_year", amount: number) =>
    event({
      date: "2025-06-01",
      includedGain: { longTerm: included },
      basisAdjustment: { holdingPeriod, amount: { longTerm: amount } },
      disposition: { form1099BReceived: true },
    });
  const held = (dateAcquired: string, events: QofEventValue[], value = {}) =>
    qofInvestmentGap(
      investment("held", {
        dateAcquired,
        deferredGain: { longTerm: 100000 },
        events,
        heldAtYearEnd: false,
        ...value,
      }),
    );

  it("refuses a $10,000 5-year increase on an investment of 2022-06-01 sold 2025-06-01 (3 years)", () => {
    expect(held("2022-06-01", [sale(90000, "5_year", 10000)])).toContain("held 5 years");
  });

  it("refuses a 7-year increase on an investment held 6 years", () => {
    expect(held("2019-06-02", [sale(85000, "7_year", 15000)])).toContain("held 7 years");
  });

  it("accepts the increases on the anniversary: 10% at 5 years, 15% in all at 7 years", () => {
    expect(held("2020-06-01", [sale(90000, "5_year", 10000)])).toBeUndefined();
    expect(held("2018-06-01", [sale(85000, "7_year", 15000)])).toBeUndefined();
  });

  it("counts the holding period of an investment received from another taxpayer as stated (code F)", () => {
    const received = { specialGainCode: "F" as const };
    expect(held("2023-06-01", [sale(90000, "5_year", 10000)], received)).toBeUndefined();
  });

  it("refuses an increase above 10% (5-year) or 15% (7-year) of the deferred gain", () => {
    expect(held("2020-06-01", [sale(80000, "5_year", 10001)])).toContain("10%");
    expect(held("2018-06-01", [sale(80000, "7_year", 15001)])).toContain("15%");
  });

  it("refuses included gain and increases that add to more than the deferred gain", () => {
    expect(held("2020-06-01", [sale(95000, "5_year", 10000)])).toContain("more than");
  });
});
