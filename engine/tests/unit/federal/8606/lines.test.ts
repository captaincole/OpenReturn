/* Source: 2025 Instructions for Form 8606, Parts I and II, and the limits of the form's arithmetic. */

import { describe, expect, it } from "vitest";
import type { TraditionalIraFactValue } from "../../../../src/facts/index.js";
import type { IraHolder } from "../../../../src/federal/8606/filingInfo.js";
import {
  line15bOf,
  line15cWorksheet,
  line4bOfFilers,
  line4bPart,
  line6Of,
  partIFigures,
  partIIFigures,
  scaledRatioOf,
} from "../../../../src/federal/8606/lines.js";

/* A person whose answers are `ira` and whose line 7 is `line7`. */
function holder(
  ira: TraditionalIraFactValue,
  line7: number,
  extra: Partial<IraHolder> = {},
): IraHolder {
  const basis = (ira.nondeductibleContributions ?? 0) + (ira.basisPriorYears ?? 0);
  return {
    owner: "taxpayer",
    ira,
    iraDistributionsGross: line7 + (ira.convertedToRoth ?? 0),
    basis,
    line7,
    partI: true,
    line1FromWorksheet: false,
    worksheetWages: 0,
    rothDistribution: false,
    rothRows: [],
    ...extra,
  };
}

describe("Form 8606 line 6", () => {
  it("instructions example: $50,000 less a $10,000 2025 repayment is $40,000 (repayments-in-2025::b01)", () => {
    expect(line6Of(50000, 10000)).toBe(40000);
  });
  it("is never below zero", () => {
    expect(line6Of(3000, 10000)).toBe(0);
  });
  it("subtracts the repayment in Part I", () => {
    const figures = partIFigures(
      holder({ basisPriorYears: 1000, yearEndValue: 50000, repaymentsIn2025: 10000 }, 20000),
      0,
    );
    expect(figures?.line6).toBe(40000);
    expect(figures?.line9).toBe(60000);
  });
});

describe("Form 8606 line 15b", () => {
  it("instructions Example 1: 30,000 × 22,000 / 33,000 = 20,000", () => {
    expect(line15bOf(30000, 33000, 22000)).toBe(20000);
  });
  it("instructions Example 2: 35,000 × 33,000 / 38,500 = 30,000", () => {
    expect(line15bOf(35000, 38500, 33000)).toBe(30000);
  });
  it("all distributions qualified: line 15a", () => {
    expect(line15bOf(30000, 33000, 33000)).toBe(30000);
  });
  it("is blank without a qualified disaster distribution", () => {
    expect(line15bOf(30000, 33000, undefined)).toBeUndefined();
  });
});

describe("2025 Line 15c Worksheet", () => {
  it("Example 1: $3,000 of a $5,000 adoption distribution repaid; line 15c is $7,000", () => {
    expect(line15cWorksheet(10000, 0, 12500, 5000, 3000)).toEqual({
      line3a: 5000,
      line3b: 0.4,
      line3c: 4000,
      line3d: 3000,
      line3e: 3000,
      line4: 10000,
      line5: 7000,
      line6: undefined,
    });
  });
  it("Example 2: all $5,000 repaid; line 15c is $6,000 and line 6 is $1,000", () => {
    const sheet = line15cWorksheet(10000, 0, 12500, 5000, 5000);
    expect([sheet?.line3c, sheet?.line3e, sheet?.line5, sheet?.line6]).toEqual([
      4000, 4000, 6000, 1000,
    ]);
  });
  it("Example 3: a $3,000 repayment in 2026 (an amended return); line 15c is $7,000", () => {
    expect(line15cWorksheet(10000, 0, 12500, 5000, 3000)?.line5).toBe(7000);
  });
  it("Example 4: domestic abuse and adoption distributions, $3,000 repaid; line 15c is $5,000", () => {
    const sheet = line15cWorksheet(8000, 0, 12500, 12500, 3000);
    expect([sheet?.line3b, sheet?.line3c, sheet?.line3e, sheet?.line5]).toEqual([
      1, 8000, 3000, 5000,
    ]);
    expect(sheet?.line6).toBeUndefined();
  });
  it("is not completed without a repayment (the worksheet's question is No)", () => {
    expect(line15cWorksheet(10000, 0, 12500, 5000, 0)).toBeUndefined();
    expect(line15cWorksheet(10000, 0, 12500, 0, 3000)).toBeUndefined();
  });
  it("line 15c is never below zero", () => {
    expect(line15cWorksheet(1000, 900, 5000, 5000, 5000)?.line5).toBe(0);
  });
  it("Part I line 15c takes the worksheet's line 5", () => {
    const figures = partIFigures(
      holder(
        {
          basisPriorYears: 0,
          yearEndValue: 0,
          repayableDistributions: 5000,
          repaymentsOfRepayableDistributions: 3000,
        },
        12500,
      ),
      0,
    );
    // No basis: line 3c is 12,500 × 0.4 = 5,000, line 3e the $3,000 repaid.
    expect([figures?.line15a, figures?.line15c, figures?.worksheet?.line5]).toEqual([
      12500, 9500, 9500,
    ]);
  });
});

describe("Form 8606 Part I", () => {
  it("No after line 3: line 14 is line 3, and the earlier worksheet amount waits", () => {
    const figures = partIFigures(
      holder(
        { nondeductibleContributions: 7000, basisPriorYears: 2000, earlierWorksheetBasis: 400 },
        0,
      ),
      7000,
    );
    expect([figures?.line3, figures?.line14, figures?.line6]).toEqual([9000, 9000, undefined]);
  });
  it("line 14 adds line 6 of an earlier Line 15c Worksheet (line-14::b01)", () => {
    const figures = partIFigures(
      holder({ basisPriorYears: 10000, yearEndValue: 80000, earlierWorksheetBasis: 1000 }, 20000),
      0,
    );
    expect([figures?.line12, figures?.line13, figures?.line14]).toEqual([2000, 2000, 9000]);
  });
  it("instructions line 4 example: $1,000 on line 1, not on line 4", () => {
    const figures = partIFigures(
      holder(
        { nondeductibleContributions: 1000, contributionsMadeIn2026: 0, yearEndValue: 5000 },
        500,
      ),
      1000,
    );
    expect([figures?.line4, figures?.line5]).toEqual([0, 1000]);
  });
  it("line 10 is at most 1.000", () => {
    expect(scaledRatioOf(30000, 20000)).toBe(100000);
    expect(scaledRatioOf(0, 0)).toBeUndefined();
  });
  it("line 10 rounds once, not to cents of the scaled ratio first (as 8815-F1)", () => {
    // 1,191 / 100,042 = 0.0119049999: 0.01190, not 0.01191.
    expect(scaledRatioOf(1191, 100042)).toBe(1190);
  });
  it("the nontaxable lines add up: line 13 = line 11 + line 12, line 15a = line 7 − line 12", () => {
    const figures = partIFigures(
      holder({ basisPriorYears: 26000, yearEndValue: 150000, convertedToRoth: 20000 }, 17000),
      0,
    )!;
    expect(figures.line13).toBe((figures.line11 ?? 0) + (figures.line12 ?? 0));
    expect(figures.line15a).toBe(17000 - (figures.line12 ?? 0));
  });
  it("is undefined when Part I does not apply", () => {
    expect(partIFigures(holder({ convertedToRoth: 5000 }, 0, { partI: false }), 0)).toBeUndefined();
  });
});

describe("Form 8606 Part II", () => {
  it("without Part I, line 17 is the basis (line-17::b01)", () => {
    const person = holder({ basisPriorYears: 1500, convertedToRoth: 9000 }, 0, { partI: false });
    expect(partIIFigures(person, undefined)).toEqual({ line16: 9000, line17: 1500, line18: 7500 });
  });
  it("with Part I, lines 16 and 17 copy lines 8 and 11", () => {
    const ira = { nondeductibleContributions: 7000, yearEndValue: 0, convertedToRoth: 7050 };
    const person = holder({ ...ira, contributionsMadeIn2026: 0 }, 0);
    const one = partIFigures(person, 7000);
    expect(partIIFigures(person, one)).toEqual({ line16: 7050, line17: 7000, line18: 50 });
    // Line 4 waits for the 2026 part of line 1, and so do lines 11 and 17.
    const waiting = holder(ira, 0);
    expect(partIIFigures(waiting, partIFigures(waiting, 7000))?.line17).toBeUndefined();
  });
  it("a whole conversion with more basis: Part I is skipped and line 18 is below zero (QUESTIONS.md 8)", () => {
    // Basis $8,000, the whole $5,000 IRA converted: face Part I needs "part, but not all".
    const person = holder({ basisPriorYears: 8000, yearEndValue: 0, convertedToRoth: 5000 }, 0, {
      partI: false,
    });
    expect(partIIFigures(person, undefined)).toEqual({ line16: 5000, line17: 8000, line18: -3000 });
  });
  it("is undefined without a conversion", () => {
    expect(partIIFigures(holder({ basisPriorYears: 100 }, 1000), undefined)).toBeUndefined();
  });
});

describe("Form 1040 line 4b parts", () => {
  const aeron = holder(
    {
      nondeductibleContributions: 8000,
      contributionsMadeIn2026: 3000,
      basisPriorYears: 18000,
      yearEndValue: 152000,
      convertedToRoth: 20000,
      repaymentsIn2025: 2000,
      repayableDistributions: 5000,
      repaymentsOfRepayableDistributions: 2000,
      earlierWorksheetBasis: 400,
    },
    17000,
  );
  const ilvane = holder(
    {
      nondeductibleContributions: 7000,
      contributionsMadeIn2026: 0,
      yearEndValue: 0,
      convertedToRoth: 7050,
    },
    0,
    { owner: "spouse" },
  );
  it("one person: line 15c plus line 18 (aeron: 12,909 + 17,540)", () => {
    expect(line4bPart(aeron)).toEqual({ amount: 30449 });
  });
  it("two filers add up (aeron + ilvane: 30,449 + 50)", () => {
    expect(line4bOfFilers([aeron, ilvane])).toEqual({ amount: 30499 });
  });
  it("a line 18 below zero adds nothing (line-18::b01)", () => {
    const loss = holder({ basisPriorYears: 8000, convertedToRoth: 5000 }, 0, { partI: false });
    expect(line4bPart(loss)).toEqual({ amount: 0 });
  });
  it("waits while line 6 is not stated", () => {
    const waiting = holder({ basisPriorYears: 1000 }, 5000);
    expect(line4bOfFilers([waiting, ilvane])).toBeUndefined();
  });
  it("a line 1 gap with a distribution is a gap", () => {
    const gap = holder({ contributions: 7000 }, 5000, {
      line1FromWorksheet: true,
      line1Gap: "gap",
    });
    expect(line4bOfFilers([aeron, gap])).toEqual({ gap: "gap" });
  });
});
