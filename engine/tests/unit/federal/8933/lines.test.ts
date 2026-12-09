/*
 * Form 8933's pure arithmetic: the rate table, the Part III paths, the bond
 * reduction and line 7. The instructions print no example with numbers, so
 * these are limit and edge tests on the printed rules.
 */

import { describe, expect, it } from "vitest";
import { monthYear, usDate } from "../../../../src/federal/8933/cells.js";
import {
  BOND_REDUCTION_CAP,
  bondReduction,
  electedCreditLines,
  INCREASED_CREDIT_MULTIPLIER,
  limitedDisplacementFactor,
  storagePathLines,
  utilizationLines,
} from "../../../../src/federal/8933/lines.js";
import {
  RATE_TABLE,
  rateOf,
  rateTierOf,
  scheduleEBoxOf,
} from "../../../../src/federal/8933/rates.js";

const facility = (
  placedInService: string,
  extra: Partial<Parameters<typeof rateTierOf>[0]> = {},
) => ({
  placedInService,
  directAirCapture: false,
  section45QB3Election: false,
  section45QF6Election: false,
  ...extra,
});

describe("Form 8933 rates (irs-8933-inst-2025::sec::how-to-figure-the-credit::b03, b04; line-28a to line-28c)", () => {
  it("prints every 2025 rate the instructions list", () => {
    expect(RATE_TABLE.old_equipment).toMatchObject({ disposal: 28.43, other: 14.21 });
    expect(RATE_TABLE.new_equipment_2018).toMatchObject({ disposal: 46.96, other: 32.54 });
    expect(RATE_TABLE.after_2022).toMatchObject({ disposal: 17, other: 12 });
    expect(RATE_TABLE.after_july_4_2025).toMatchObject({ disposal: 17, other: 17 });
    expect(RATE_TABLE.direct_air_capture).toMatchObject({ disposal: 36, other: 26 });
  });

  it("each placed-in-service edge picks its tier", () => {
    expect(rateTierOf(facility("2018-02-08"))).toHaveProperty("gap");
    expect(rateTierOf(facility("2018-02-09"))).toBe("new_equipment_2018");
    expect(rateTierOf(facility("2022-12-31"))).toBe("new_equipment_2018");
    // DECISION (2026-11-28): 2023 is "after 2022", as the form prints.
    expect(rateTierOf(facility("2023-01-01"))).toBe("after_2022");
    expect(rateTierOf(facility("2025-07-04"))).toBe("after_2022");
    expect(rateTierOf(facility("2025-07-05"))).toBe("after_july_4_2025");
  });

  it("the elections: 45Q(b)(3) takes the old-equipment rates; 45Q(f)(6) treats the facility as placed in service February 9, 2018", () => {
    expect(rateTierOf(facility("2020-05-01", { section45QB3Election: true }))).toBe(
      "old_equipment",
    );
    expect(rateTierOf(facility("2010-05-01", { section45QF6Election: true }))).toBe(
      "new_equipment_2018",
    );
    expect(
      rateTierOf(
        facility("2010-05-01", { section45QF6Election: true, section45QB3Election: true }),
      ),
    ).toBe("old_equipment");
    // 8933-F2: section 45Q(f)(6) applies only to facilities placed in service before Feb. 9, 2018.
    expect(rateTierOf(facility("2018-02-09", { section45QF6Election: true }))).toHaveProperty(
      "gap",
    );
    expect(rateTierOf(facility("2024-06-01", { section45QF6Election: true }))).toHaveProperty(
      "gap",
    );
  });

  it("a DAC facility after 2022 takes $36 and $26; before 2023 the 2018 amounts", () => {
    expect(rateTierOf(facility("2024-03-01", { directAirCapture: true }))).toBe(
      "direct_air_capture",
    );
    expect(rateTierOf(facility("2022-03-01", { directAirCapture: true }))).toBe(
      "new_equipment_2018",
    );
    expect(rateOf("direct_air_capture", "utilization")).toBe(26);
  });

  it("Schedule E line 17 has a box for each rate but $17 on injection or utilization", () => {
    expect(scheduleEBoxOf("after_july_4_2025", "disposal")).toBe("17e");
    expect(scheduleEBoxOf("after_july_4_2025", "injection")).toBeUndefined();
    expect(scheduleEBoxOf("new_equipment_2018", "injection")).toBe("17d");
  });
});

describe("Form 8933 Part III paths", () => {
  it("line 1: d adds b and c, f takes e off, h is f times g, i is h times 5 with line 33", () => {
    const lines = storagePathLines({ measured: 1250, byYou: 900, byAnother: 300 }, 100, 36, true);
    expect(lines).toMatchObject({ d: 1200, e: 100, f: 1100, credit: 39600, increased: 198000 });
    const plain = storagePathLines(
      { measured: 1250, byYou: 900, byAnother: 300 },
      undefined,
      17,
      false,
    );
    expect(plain).toMatchObject({ e: undefined, f: 1200, credit: 20400, increased: 20400 });
  });

  it("the increased amount is exactly five times the credit", () => {
    const lines = storagePathLines({ measured: 7, byYou: 7, byAnother: 0 }, undefined, 28.43, true);
    expect(lines.increased).toBe(lines.credit * INCREASED_CREDIT_MULTIPLIER);
  });

  it("line 3: the displacement factor between f and the rate, limited to 0 to 1 at two places", () => {
    const lines = utilizationLines({ measured: 160, byYou: 0, byAnother: 150 }, 50, 0.85, 26, true);
    expect(lines).toMatchObject({ f: 100, displacedTons: 85, credit: 2210, increased: 11050 });
    expect(limitedDisplacementFactor(1.4)).toBe(1);
    expect(limitedDisplacementFactor(-0.2)).toBe(0);
    expect(limitedDisplacementFactor(0.856)).toBe(0.86);
  });

  it("8933-F5: storagePathLines floors net tons at zero so excess elections never produce negative credits", () => {
    const lines = storagePathLines(
      { measured: 20000, byYou: 20000, byAnother: 0 },
      25000,
      17,
      false,
    );
    expect(lines.f).toBe(0);
    expect(lines.credit).toBe(0);
    expect(lines.increased).toBe(0);
  });

  it("8933-F18: utilizationLines caps displaced tons at capturedCap (26 CFR 1.45Q-4(b)(2))", () => {
    const lines = utilizationLines(
      { measured: 20000, byYou: 20000, byAnother: 0 },
      undefined,
      0.9,
      12,
      true,
      15000,
    );
    expect(lines.displacedTons).toBe(15000);
    expect(lines.credit).toBe(180000);
    expect(lines.increased).toBe(900000);
  });
});

describe("Form 8933 date formatting guards (8933-schedule-a-F4, 8933-schedule-f-F5)", () => {
  it("usDate and monthYear return undefined on empty or malformed strings", () => {
    expect(usDate("")).toBeUndefined();
    expect(usDate("   ")).toBeUndefined();
    expect(usDate("not-a-date")).toBeUndefined();
    expect(usDate("2025-04-15")).toBe("04/15/2025");
    expect(monthYear("")).toBeUndefined();
    expect(monthYear("   ")).toBeUndefined();
    expect(monthYear("bad")).toBeUndefined();
    expect(monthYear("2025-04")).toBe("04/2025");
    expect(monthYear("2025-04-15")).toBe("04/2025");
  });
});

describe("Form 8933 lines 5a to 5d (credit-reduced-for-tax-exempt-bond::b01)", () => {
  it("the smaller of the bond fraction and 15%", () => {
    expect(bondReduction(235050, 200000, 2000000)).toEqual({
      ratio: 0.1,
      line5b: 23505,
      line5c: 35258,
      line5d: 23505,
    });
    const heavy = bondReduction(100000, 900000, 1000000);
    expect(heavy.line5d).toBe(heavy.line5c);
    expect(heavy.line5d).toBe(100000 * BOND_REDUCTION_CAP);
  });

  it("the reduction never passes 15% of line 4", () => {
    for (const proceeds of [0, 50000, 150000, 1000000]) {
      const { line5d } = bondReduction(80000, proceeds, 1000000);
      expect(line5d).toBeLessThanOrEqual(80000 * BOND_REDUCTION_CAP);
    }
  });
});

describe("Form 8933 line 7 (line-7e::b01)", () => {
  const row = (ein: string, tons: number, rate: number) => ({
    ein,
    tons,
    rate,
    credit: tons * rate,
  });

  it("the three largest elections by dollars on 7a to 7c, the rest on 7e, and 7f the total", () => {
    const lines = electedCreditLines([
      row("00-0000001", 100, 17),
      row("00-0000002", 1000, 12),
      row("00-0000003", 50, 36),
      row("00-0000004", 400, 46.96),
    ]);
    expect(lines.rows.map((each) => each.ein)).toEqual(["00-0000004", "00-0000002", "00-0000003"]);
    expect(lines.line7d).toBe(18784 + 12000 + 1800);
    expect(lines.line7e).toBe(1700);
    expect(lines.line7f).toBe(lines.line7d + lines.line7e);
  });

  it("three or fewer elections leave nothing for 7e", () => {
    const lines = electedCreditLines([row("00-0000001", 2000, 32.54)]);
    expect(lines).toMatchObject({ line7d: 65080, line7e: 0, line7f: 65080 });
  });
});
