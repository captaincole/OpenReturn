/*
 * Schedule CA (540NR) column E lines the instructions figure
 * (figuredColumnE.ts): each case, the case where the line stays stated
 * (undefined), and a wait or a gap of a line it reads.
 */

import { describe, expect, it } from "vitest";
import {
  CA_STATED_AMOUNT_LINES,
  type CaResidencyFactValue,
  type CaStatedAmountLine,
} from "../../../../../src/facts/index.js";
import {
  figuredColumnE,
  nonresidentAllYear,
  type ColumnE,
  type ColumnEContext,
} from "../../../../../src/state/ca/schedule-ca-540nr/figuredColumnE.js";
import type { ScheduleCa540NRFilingInfo } from "../../../../../src/state/ca/schedule-ca-540nr/filingInfo.js";
import type { PartIILine } from "../../../../../src/state/ca/schedule-ca-540nr/partIILines.js";
import { unsupported } from "../../../../../src/types.js";

const NONRESIDENT: CaResidencyFactValue = {
  residency: "nonresident",
  domicileState: "OR",
  nonresidentAllYearState: "OR",
  daysInCalifornia: 92,
  ownedCaliforniaProperty: false,
};
const MOVED_IN: CaResidencyFactValue = {
  residency: "part_year_resident",
  domicileState: "CA",
  becameResident: { state: "NV", date: "12/01/2025" },
  daysInCalifornia: 40,
  ownedCaliforniaProperty: false,
};
const MOVED_OUT: CaResidencyFactValue = {
  residency: "part_year_resident",
  domicileState: "NV",
  becameNonresident: { state: "NV", date: "09/30/2025" },
  daysInCalifornia: 273,
  ownedCaliforniaProperty: false,
};

const amount = (value: number): ColumnE => ({ kind: "amount", value });

/*
 * A context from column D and column E amounts by line. A column E line not
 * named is figured when it can be (as columns.ts does), else blank.
 */
function contextOf(options: {
  columnD?: Partial<Record<PartIILine, number>>;
  columnE?: Partial<Record<PartIILine, ColumnE>>;
  adjusted?: PartIILine[];
  info?: Partial<ScheduleCa540NRFilingInfo>;
}): ColumnEContext {
  const context: ColumnEContext = {
    info: {
      filingStatus: "single",
      caResidencyTaxpayer: NONRESIDENT,
      ...options.info,
    } as ScheduleCa540NRFilingInfo,
    columnD: (line) => options.columnD?.[line],
    columnE: (line) =>
      options.columnE?.[line] ??
      (CA_STATED_AMOUNT_LINES.includes(line as CaStatedAmountLine)
        ? figuredColumnE(line as CaStatedAmountLine, context)
        : undefined) ?? { kind: "blank" },
    hasAdjustment: (line) => options.adjusted?.includes(line) ?? false,
  };
  return context;
}

/* The scenario malenarin, a nonresident all year. */
const MALENARIN = {
  columnD: {
    b3: 40_000,
    c15: 2_826,
    c16: 5_000,
    c17: 4_800,
    c19a: 12_000,
    c20: 7_000,
    c27: 44_244,
  },
  columnE: {
    "1z": amount(9_600),
    b10: amount(25_600),
    b3: amount(16_000),
    c18: amount(0),
  },
} as const;

describe("nonresidentAllYear", () => {
  it("needs the taxpayer, and the spouse on a joint return, to be nonresidents", () => {
    expect(nonresidentAllYear(NONRESIDENT, undefined, false)).toBe(true);
    expect(nonresidentAllYear(NONRESIDENT, NONRESIDENT, true)).toBe(true);
    expect(nonresidentAllYear(NONRESIDENT, MOVED_IN, true)).toBe(false);
    expect(nonresidentAllYear(NONRESIDENT, undefined, true)).toBe(false);
    expect(nonresidentAllYear(MOVED_OUT, undefined, false)).toBe(false);
    expect(nonresidentAllYear(undefined, undefined, false)).toBe(false);
  });
});

describe("lines 4b, 5b, Section B line 2a and Section C line 18 of a nonresident", () => {
  for (const line of ["4b", "5b", "b2a", "c18"] as const) {
    it(`line ${line}: 0 with a column D amount, blank without`, () => {
      expect(figuredColumnE(line, contextOf({ columnD: { [line]: 3_000 } }))).toEqual(amount(0));
      expect(figuredColumnE(line, contextOf({}))).toEqual({ kind: "blank" });
    });

    it(`line ${line}: stated for a part-year resident`, () => {
      const context = contextOf({
        columnD: { [line]: 3_000 },
        info: { caResidencyTaxpayer: MOVED_OUT },
      });
      expect(figuredColumnE(line, context)).toBeUndefined();
    });
  }

  it("stays stated on a joint return when the spouse is a part-year resident", () => {
    const context = contextOf({
      columnD: { "5b": 6_000 },
      info: { filingStatus: "married_filing_jointly", caResidencySpouse: MOVED_IN },
    });
    expect(figuredColumnE("5b", context)).toBeUndefined();
  });
});

describe("Section C line 14, moving expenses", () => {
  const moving = (info: Partial<ScheduleCa540NRFilingInfo>) =>
    figuredColumnE("c14", contextOf({ columnD: { c14: 4_200 }, info }));

  it("a move into California takes column D", () => {
    expect(moving({ caResidencyTaxpayer: MOVED_IN })).toEqual(amount(4_200));
  });

  it("a move out of California enters -0-", () => {
    expect(moving({ caResidencyTaxpayer: MOVED_OUT })).toEqual(amount(0));
  });

  it("a move out with California-source pay from the new job takes the stated limited amount", () => {
    expect(moving({ caResidencyTaxpayer: MOVED_OUT, californiaAmounts: { c14: 1_050.4 } })).toEqual(
      amount(1_050),
    );
  });

  it("no move into or out of California, or a move each way: stated", () => {
    expect(moving({ caResidencyTaxpayer: NONRESIDENT })).toBeUndefined();
    expect(
      moving({
        filingStatus: "married_filing_jointly",
        caResidencyTaxpayer: MOVED_IN,
        caResidencySpouse: MOVED_OUT,
      }),
    ).toBeUndefined();
  });

  it("no column D amount: stated (blank)", () => {
    expect(figuredColumnE("c14", contextOf({ info: { caResidencyTaxpayer: MOVED_IN } }))).toBe(
      undefined,
    );
  });
});

describe("Section C lines 15, 16 and 17: the self-employment ratio", () => {
  it("the scenario malenarin: 16,000 of 40,000 of self-employment income is California's", () => {
    const context = contextOf(MALENARIN);
    expect(figuredColumnE("c15", context)).toEqual(amount(1_130));
    expect(figuredColumnE("c16", context)).toEqual(amount(2_000));
    expect(figuredColumnE("c17", context)).toEqual(amount(1_920));
  });

  it("adds farm income (line 6) to business income (line 3)", () => {
    const context = contextOf({
      columnD: { b3: 30_000, b6: 10_000, c17: 4_000 },
      columnE: { b3: amount(10_000), b6: amount(10_000) },
    });
    expect(figuredColumnE("c17", context)).toEqual(amount(2_000));
  });

  it("caps the ratio at 1 and floors it at 0", () => {
    const over = contextOf({
      columnD: { b3: 10_000, c16: 3_000 },
      columnE: { b3: amount(12_000) },
    });
    const loss = contextOf({
      columnD: { b3: 10_000, c16: 3_000 },
      columnE: { b3: amount(-2_000) },
    });
    expect(figuredColumnE("c16", over)).toEqual(amount(3_000));
    expect(figuredColumnE("c16", loss)).toEqual(amount(0));
  });

  it("waits while line 3 column E waits, and carries its gap", () => {
    const gap = unsupported("line 3 gap");
    const waits = contextOf({
      columnD: { b3: 10_000, c17: 3_000 },
      columnE: { b3: { kind: "waits" } },
    });
    const gapped = contextOf({
      columnD: { b3: 10_000, c17: 3_000 },
      columnE: { b3: { kind: "gap", gap } },
    });
    expect(figuredColumnE("c17", waits)).toEqual({ kind: "waits" });
    expect(figuredColumnE("c17", gapped)).toEqual({ kind: "gap", gap });
  });

  it("line 15 takes the stated amount with a California difference on line 3 or line 6 (column A is not column D)", () => {
    const stated = { info: { californiaAmounts: { c15: 1_130 } } };
    expect(
      figuredColumnE("c15", contextOf({ ...MALENARIN, ...stated, adjusted: ["b3"] })),
    ).toBeUndefined();
    expect(
      figuredColumnE("c15", contextOf({ ...MALENARIN, ...stated, adjusted: ["b6"] })),
    ).toBeUndefined();
    expect(figuredColumnE("c16", contextOf({ ...MALENARIN, adjusted: ["b3"] }))).toEqual(
      amount(2_000),
    );
  });

  it("line 15 with a California difference on line 3 and no stated amount is a named gap, not a silent ratio", () => {
    // Review finding: $40,000 of Schedule C profit, $2,826 of line 15, and a column C amount on line 3.
    const result = figuredColumnE("c15", contextOf({ ...MALENARIN, adjusted: ["b3"] }));
    expect(result?.kind).toBe("gap");
    expect(result?.kind === "gap" && result.gap.reason).toContain("ca_540nr.california_amount.c15");
    // Blank with no column D amount on line 15.
    const noLine15 = { ...MALENARIN, columnD: { ...MALENARIN.columnD, c15: undefined } };
    expect(figuredColumnE("c15", contextOf({ ...noLine15, adjusted: ["b3"] }))).toBeUndefined();
  });

  it("blank when column D is blank", () => {
    expect(figuredColumnE("c16", contextOf({ columnE: { b3: amount(5_000) } }))).toEqual({
      kind: "blank",
    });
  });
});

describe("Section C line 19a, alimony paid", () => {
  /*
   * malenarin: California AGI without the alimony deduction is
   * 25,600 − (1,130 + 2,000 + 1,920 + 0 + 7,000) = 13,550; total AGI without it
   * is 44,244 + 12,000 = 56,244; 12,000 × 13,550 ÷ 56,244 = 2,890.97.
   */
  it("a nonresident multiplies column D by the California ratio", () => {
    expect(figuredColumnE("c19a", contextOf(MALENARIN))).toEqual(amount(2_891));
  });

  it("a part-year resident states the line", () => {
    const context = contextOf({ ...MALENARIN, info: { caResidencyTaxpayer: MOVED_OUT } });
    expect(figuredColumnE("c19a", context)).toBeUndefined();
  });

  it("the ratio is at most 1", () => {
    const context = contextOf({
      columnD: { c19a: 6_000, c27: 10_000 },
      columnE: { b10: amount(40_000) },
    });
    expect(figuredColumnE("c19a", context)).toEqual(amount(6_000));
  });
});

describe("Section C line 20, the IRA deduction", () => {
  it("Susan: the $2,000 deduction is limited to her $500 of California wages", () => {
    const context = contextOf({
      columnD: { c20: 2_000 },
      columnE: { "1z": amount(500) },
      info: { caResidencyTaxpayer: MOVED_IN },
    });
    expect(figuredColumnE("c20", context)).toEqual(amount(500));
  });

  // Decision schedule-ca-540nr-1: a $1,000 column B subtraction leaves $6,000 in column D, the cap.
  it("is capped by column D, not the federal column A", () => {
    const context = contextOf({ columnD: { c20: 6_000 }, columnE: { "1z": amount(9_600) } });
    expect(figuredColumnE("c20", context)).toEqual(amount(6_000));
  });

  it("the scenario malenarin: California compensation 22,470 allows all 7,000", () => {
    expect(figuredColumnE("c20", contextOf(MALENARIN))).toEqual(amount(7_000));
  });

  it("blank when column D is blank", () => {
    expect(figuredColumnE("c20", contextOf({ columnE: { "1z": amount(500) } }))).toEqual({
      kind: "blank",
    });
  });
});

describe("the other lines", () => {
  it("stay stated", () => {
    for (const line of ["1a", "2b", "3b", "7a", "b3", "b5", "c12", "c21", "c24z"] as const) {
      expect(figuredColumnE(line, contextOf(MALENARIN))).toBeUndefined();
    }
  });
});
