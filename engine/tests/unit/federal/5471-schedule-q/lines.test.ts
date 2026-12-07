/*
 * Schedule Q's arithmetic (federal/5471-schedule-q/lines.ts): the two
 * published examples of the Form 5471 instructions, then limit tests that
 * need no source (a total is the sum of its parts, the TOTAL Schedule Q adds
 * the others, columns (xi) and (xvi)).
 */

import { describe, expect, it } from "vitest";
import type { ScheduleQStated } from "../../../../src/facts/index.js";
import {
  computeScheduleQ,
  mergeCells,
  netIncome,
  statedCells,
} from "../../../../src/federal/5471-schedule-q/lines.js";

const compute = (stated: ScheduleQStated) => computeScheduleQ(statedCells(stated));

const base: ScheduleQStated = { categoryCode: "GEN", source: "foreign" };

describe("published examples", () => {
  it("irs-5471-inst-2025::sec::line-1-5::b05, b06: a high-tax unit leaves line 1a and adds to line 4", () => {
    const schedule = compute({
      ...base,
      categoryCode: "PAS",
      passiveGroupingCode: "i",
      subpartFUnits: {
        dividendsInterestRentsRoyaltiesAnnuities: [
          {
            unitName: "(1)",
            grossIncome: 50,
            otherCurrentYearTaxes: 20,
            creditableForeignTaxesUsd: 20,
            highTaxException: true,
          },
          {
            unitName: "(2)",
            grossIncome: 100,
            otherCurrentYearTaxes: 5,
            creditableForeignTaxesUsd: 5,
          },
          {
            unitName: "(3)",
            grossIncome: 75,
            otherCurrentYearTaxes: 3,
            creditableForeignTaxesUsd: 3,
          },
        ],
      },
    });
    expect(schedule.totals["1a"]?.cells).toMatchObject({ ii: 175, x: 8, xii: 8 });
    expect(schedule.totals["4"]?.cells.ii).toBe(50);
    expect(schedule.totals["4"]?.cells.x).toBe(20);
    // "No amount is reported in column (xii) of line 4."
    expect(schedule.totals["4"]?.cells.xii).toBeUndefined();
  });

  it("irs-5471-inst-2025::sec::line-4-6::b02, b03: line 4 adds both exclusions to its own units", () => {
    const schedule = compute({
      ...base,
      subpartFUnits: {
        foreignBaseCompanySales: [
          {
            unitName: "1a(1)",
            grossIncome: 100,
            otherCurrentYearTaxes: 35,
            creditableForeignTaxesUsd: 35,
            highTaxException: true,
          },
          {
            unitName: "1a(2)",
            grossIncome: 75,
            otherCurrentYearTaxes: 5,
            creditableForeignTaxesUsd: 5,
          },
        ],
      },
      testedUnits: [
        {
          unitName: "3(1)",
          grossIncome: 200,
          otherCurrentYearTaxes: 70,
          creditableForeignTaxesUsd: 70,
          highTaxExclusion: true,
        },
        {
          unitName: "3(2)",
          grossIncome: 150,
          otherCurrentYearTaxes: 10,
          creditableForeignTaxesUsd: 10,
        },
      ],
      residualUnits: [{ unitName: "4(1)", grossIncome: 300, otherCurrentYearTaxes: 105 }],
    });
    expect(schedule.totals["4"]?.cells.ii).toBe(600);
    expect(schedule.totals["4"]?.cells.x).toBe(210);
    expect(schedule.totals["4"]?.cells.xii).toBeUndefined();
    expect(schedule.totals["1g"]?.cells).toMatchObject({ ii: 75, x: 5, xii: 5 });
    expect(schedule.totals["3"]?.cells).toMatchObject({ ii: 150, x: 10, xii: 10 });
  });
});

describe("columns (xi) and (xvi) (irs-5471-schq-face-2025::sec::face-page-2::b01)", () => {
  const unit = {
    unitName: "Unit",
    grossIncome: 1000,
    definitelyRelatedExpenses: 100,
    relatedPersonInterestExpense: 50,
    otherInterestExpense: 40,
    researchAndExperimentalExpenses: 30,
    otherExpenses: 20,
    taxOnReattributedIncome: 10,
    taxOnOtherDisregardedPayments: 5,
    otherCurrentYearTaxes: 45,
    creditableForeignTaxesUsd: 999,
    averageAssetValue: 5000,
    lossAllocation: 100,
  };

  it("column (xi) is column (ii) less columns (iii) through (x), not (xii) or (xiii)", () => {
    const row = compute({ ...base, subpartFUnits: { insurance: [unit] } }).units["1j"][0]!;
    expect(row.netIncome).toBe(1000 - 300);
    expect(row.netIncomeAfterLossAllocation).toBe(700 - 100);
  });

  it("a net loss stays negative", () => {
    expect(netIncome({ ii: 100, iii: 250 })).toBe(-150);
  });

  it("line 2 has no deduction column: column (xi) is column (ii)", () => {
    const schedule = compute({
      ...base,
      recapturedSubpartFIncome: { grossIncome: 900, lossAllocation: 300 },
    });
    expect(schedule.singles["2"]).toMatchObject({
      netIncome: 900,
      netIncomeAfterLossAllocation: 600,
    });
  });

  // Decision 5471-schedule-q-3: the total adds the printed unit rows (101 + 101), not the cents (201.00 → 201).
  it("each amount is rounded to whole units before it adds", () => {
    const schedule = compute({
      ...base,
      subpartFUnits: {
        foreignCurrencyGain: [
          { unitName: "A", grossIncome: 100.5 },
          { unitName: "B", grossIncome: 100.5 },
        ],
      },
    });
    expect(schedule.totals["1d"]?.cells.ii).toBe(202);
  });

  it("a row with no stated column leaves that total blank, not 0", () => {
    const schedule = compute({
      ...base,
      subpartFUnits: { insurance: [{ unitName: "A", grossIncome: 10 }] },
    });
    expect(schedule.totals["1j"]?.cells.iii).toBeUndefined();
    expect(schedule.totals["1j"]?.netIncome).toBe(10);
  });

  it("the columns a row does not print are not read: a line 4 unit has no column (xii)", () => {
    const schedule = compute({
      ...base,
      residualUnits: [{ unitName: "A", grossIncome: 10, ...{ creditableForeignTaxesUsd: 5 } }],
    });
    expect(schedule.units["4"][0]?.cells.xii).toBeUndefined();
  });
});

describe("totals", () => {
  const stated: ScheduleQStated = {
    ...base,
    subpartFUnits: {
      foreignBaseCompanySales: [
        { unitName: "A", grossIncome: 500, otherCurrentYearTaxes: 100, lossAllocation: 50 },
        { unitName: "B", grossIncome: 300, otherCurrentYearTaxes: 60, highTaxException: true },
      ],
    },
    internationalBoycottIncome: {
      countryCode: "UK",
      grossIncome: 40,
      creditableForeignTaxesUsd: 7,
    },
    recapturedSubpartFIncome: { grossIncome: 25, lossAllocation: 5 },
    testedUnits: [
      { unitName: "A", grossIncome: 1000, creditableForeignTaxesUsd: 90, averageAssetValue: 2000 },
      { unitName: "B", grossIncome: 800, creditableForeignTaxesUsd: 80, highTaxExclusion: true },
    ],
    residualUnits: [{ unitName: "A", grossIncome: 70, averageAssetValue: 300 }],
  };
  const schedule = compute(stated);

  it("a group with only high-tax units still prints its total row, as zeros of columns (xi) and (xvi)", () => {
    const only = compute({
      ...base,
      subpartFUnits: {
        foreignBaseCompanyServices: [{ unitName: "A", grossIncome: 9, highTaxException: true }],
      },
    });
    expect(only.totals["1h"]).toMatchObject({ netIncome: 0, netIncomeAfterLossAllocation: 0 });
    expect(only.totals["1h"]?.cells.ii).toBeUndefined();
    expect(only.totals["4"]?.cells.ii).toBe(9);
  });

  it("a line with no unit has no total row", () => {
    expect(schedule.totals["1a"]).toBeUndefined();
  });

  it("line 4 adds its own units and every high-tax unit of lines 1 and 3", () => {
    expect(schedule.totals["4"]?.cells.ii).toBe(70 + 300 + 800);
    expect(schedule.totals["4"]?.cells.xiii).toBe(300);
  });

  it("line 5 adds every line above it, line 2 included", () => {
    const five = schedule.totals["5"]!;
    expect(five.cells.ii).toBe(500 + 40 + 25 + 1000 + (70 + 300 + 800));
    expect(five.cells.x).toBe(100 + 60);
    expect(five.cells.xii).toBe(7 + 90);
    expect(five.cells.xv).toBe(50 + 5);
    expect(five.cells.xiii).toBeUndefined();
    expect(five.netIncomeAfterLossAllocation).toBe(five.netIncome - 55);
  });

  it("line 5 is the sum of every income group's column (xi): no amount is counted twice", () => {
    const groups = [
      schedule.totals["1g"]!,
      schedule.singles["1k"]!,
      schedule.singles["2"]!,
      schedule.totals["3"]!,
      schedule.totals["4"]!,
    ];
    const added = groups.reduce((total, row) => total + row.netIncome, 0);
    expect(schedule.totals["5"]?.netIncome).toBe(added);
  });

  it("with nothing stated, line 5 prints zeros in columns (xi) and (xvi)", () => {
    const empty = compute(base);
    expect(empty.totals["5"]).toMatchObject({ netIncome: 0, netIncomeAfterLossAllocation: 0 });
    expect(empty.totals["5"]?.cells.ii).toBeUndefined();
  });
});

describe("the TOTAL Schedule Q (irs-5471-inst-2025::sec::codes-for-categories-of-income::b01)", () => {
  const general: ScheduleQStated = {
    ...base,
    subpartFUnits: {
      foreignBaseCompanySales: [{ unitName: "A", countryCode: "UK", grossIncome: 100 }],
    },
    testedUnits: [{ unitName: "A", countryCode: "UK", grossIncome: 400 }],
  };
  const passive: ScheduleQStated = {
    ...base,
    categoryCode: "PAS",
    passiveGroupingCode: "iii",
    subpartFUnits: {
      foreignBaseCompanySales: [
        { unitName: "A", countryCode: "UK", grossIncome: 30 },
        { unitName: "B", countryCode: "EI", grossIncome: 20 },
      ],
    },
    internationalBoycottIncome: { countryCode: "FR", grossIncome: 5 },
  };
  const total = computeScheduleQ(mergeCells([general, passive].map(statedCells)));

  it("adds the same unit of the same line into one row", () => {
    expect(total.units["1g"].map((unit) => [unit.unitName, unit.cells.ii])).toEqual([
      ["A", 130],
      ["B", 20],
    ]);
  });

  it("each total is the sum of the same total on the other Schedules Q", () => {
    const parts = [general, passive].map(compute);
    for (const line of ["1g", "3", "5"] as const) {
      const added = parts.reduce((sum, part) => sum + (part.totals[line]?.netIncome ?? 0), 0);
      expect(total.totals[line]?.netIncome).toBe(added);
    }
  });

  it("keeps a high-tax unit apart from the same unit without the box", () => {
    const merged = mergeCells(
      [
        {
          ...general,
          subpartFUnits: {
            foreignBaseCompanySales: [{ unitName: "A", grossIncome: 10, highTaxException: true }],
          },
        },
        {
          ...passive,
          subpartFUnits: { foreignBaseCompanySales: [{ unitName: "A", grossIncome: 20 }] },
        },
      ].map(statedCells),
    );
    expect(merged.units["1g"]).toHaveLength(2);
  });

  it("a single row keeps each country code", () => {
    expect(total.singles["1k"]?.countryCodes).toEqual(["FR"]);
  });
});

describe("line 1m on a 901j Schedule Q", () => {
  it("column (i) is the sanctioned country of line C when the row names none or empty string (::codes-for-categories-of-income::b01)", () => {
    const schedule = compute({
      ...base,
      categoryCode: "901j",
      sanctionedCountryCode: "SY",
      section901jIncome: { grossIncome: 100 },
    });
    expect(schedule.singles["1m"]?.countryCodes).toEqual(["SY"]);

    const emptyCode = compute({
      ...base,
      categoryCode: "901j",
      sanctionedCountryCode: "SY",
      section901jIncome: { countryCode: "", grossIncome: 100 },
    });
    expect(emptyCode.singles["1m"]?.countryCodes).toEqual(["SY"]);
  });

  it("does not fall back to sanctionedCountryCode when line A is not 901j", () => {
    const schedule = compute({
      ...base,
      categoryCode: "GEN",
      sanctionedCountryCode: "SY",
      section901jIncome: { grossIncome: 100 },
    });
    expect(schedule.singles["1m"]?.countryCodes).toEqual([]);
  });

  it("keeps both codes when a 901j schedule's line 1m countryCode conflicts with line C", () => {
    const schedule = compute({
      ...base,
      categoryCode: "901j",
      sanctionedCountryCode: "SY",
      section901jIncome: { countryCode: "IR", grossIncome: 100 },
    });
    expect(schedule.singles["1m"]?.countryCodes).toEqual(["SY", "IR"]);
  });
});
