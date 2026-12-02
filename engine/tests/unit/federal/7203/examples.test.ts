/*
 * Form 7203's computation (passThrough/basis.ts) against every published
 * example with numbers: the instructions have none, so these are the
 * examples of the regulations they cite (26 CFR 1.1367-1(h), 1.1367-2(e),
 * 1.1366-2(a)(6)), each named by its source. Then the limits that need no
 * source: the parts add up, the columns never pass their basis.
 */

import { describe, expect, it } from "vitest";
import type {
  K1Box,
  K1FactValue,
  K1HoldingFactValue,
  ShareholderLoan,
  StockBasisAnswers,
} from "../../../../src/facts/index.js";
import {
  figureBasis,
  type BasisFigures,
  type BasisOutcome,
} from "../../../../src/federal/passThrough/basis.js";
import {
  itemsOf,
  priorYearItemsOf,
  type PassThroughEntity,
} from "../../../../src/federal/passThrough/items.js";

/* The holding's answers and the Form 7203 answers together; sCorp splits them into their two facts. */
type Answers = K1HoldingFactValue & StockBasisAnswers;
const STOCK_BASIS_FIELDS: ReadonlyArray<string> = [
  "stockAcquiredDescription",
  "section1367Election",
  "carriedNondeductibleExpenses",
  "adjustments",
  "loans",
];

function sCorp(boxes: K1Box[], answers: Answers): PassThroughEntity {
  const entries = Object.entries(answers);
  const holding = Object.fromEntries(
    entries.filter(([field]) => !STOCK_BASIS_FIELDS.includes(field)),
  ) as K1HoldingFactValue;
  const stockBasis = Object.fromEntries(
    entries.filter(([field]) => STOCK_BASIS_FIELDS.includes(field)),
  ) as StockBasisAnswers;
  const k1 = {
    form: "1120-S",
    entityName: "Corporation S",
    entityEin: "00-0000002",
    boxes,
  } as K1FactValue;
  return {
    key: "k1.s_corporation.s",
    holdingKey: "k1.holding.s",
    form: "1120-S",
    name: k1.entityName,
    ein: k1.entityEin,
    k1,
    holding,
    stockBasis,
    items: itemsOf("k1.s_corporation.s", k1),
    priorYearItems: priorYearItemsOf("k1.s_corporation.s", holding),
  };
}

function figuredOf(outcome: BasisOutcome): BasisFigures {
  if (outcome.kind !== "figured") throw new Error(`not figured: ${JSON.stringify(outcome)}`);
  return outcome.figures;
}

const figured = (boxes: K1Box[], holding: Answers) => figuredOf(figureBasis(sCorp(boxes, holding)));

const note = (balanceAtStart: number, debtBasisAtStart: number, more = {}): ShareholderLoan => ({
  kind: "formal_note",
  balanceAtStart,
  debtBasisAtStart,
  ...more,
});

const column = (figures: BasisFigures, line: keyof BasisFigures["loans"][number]) =>
  figures.loans.map((loan) => loan[line]);

describe("26 CFR 1.1367-1(h), Example 2: the order of the adjustments (cfr-26-2025::sec::s1.1367-1::h-ex2)", () => {
  it("income, then the distribution, then nondeductible expenses, then losses: $700 of basis ends at $400", () => {
    // 50 shares at $6 and 50 at $8: $700. Income $300, distribution $100, nondeductible $200, losses $300.
    const figures = figured(
      [
        { box: "4", amount: 300 },
        { box: "12", code: "ZZ", amount: 300 },
        { box: "16", code: "C", amount: 200 },
        { box: "16", code: "D", amount: 100 },
      ],
      { stockBasisAtStart: 700 },
    );
    expect(figures.stock).toMatchObject({
      line4: 300,
      line5: 1000,
      line7: 900,
      line9: 200,
      line10: 700,
      line11: 300,
      line15: 400,
    });
  });
});

describe("26 CFR 1.1366-2(a)(6)(iii), Example 2: the allowed loss shared across years (cfr-26-2025::sec::s1.1366-2)", () => {
  it("$10 of basis allows $6.25 of the carried $100 and $3.75 of this year's $60, in whole dollars", () => {
    const figures = figured([{ box: "1", amount: -60 }], {
      stockBasisAtStart: 10,
      carriedLosses: { basis: { ordinaryBusinessLoss: 100 } },
    });
    expect(
      figures.rows.map((row) => [row.current, row.carriedIn, row.fromStock, row.carriedOut]),
    ).toEqual([
      [60, 0, 4, 56],
      [0, 100, 6, 94],
    ]);
  });
});

describe("26 CFR 1.1367-2(e): the basis of the loans", () => {
  it("Example 1: a $4,000 excess reduces each debt in proportion to its basis (::e-ex1)", () => {
    // Debts 1 and 2 at $0 and $1,000 of basis; debt 3, $4,000, made this year. Income $6,000, deductions $10,000.
    const figures = figured(
      [
        { box: "1", amount: 6000 },
        { box: "12", code: "ZZ", amount: 10000 },
      ],
      {
        stockBasisAtStart: 0,
        loans: [note(1000, 0), note(5000, 1000), note(0, 0, { newLoans: 4000 })],
      },
    );
    expect(figures.stock).toMatchObject({ line10: 6000, line11: 6000, line15: 0 });
    expect(column(figures, "line30")).toEqual([0, 800, 3200]);
    expect(column(figures, "line31")).toEqual([0, 200, 800]);
    expect(figures.debt).toMatchObject({ line30: 4000, line31: 1000 });
  });

  it("Example 2: the net increase restores the repaid debt first, then the others by their reductions (::e-ex2)", () => {
    // 1998: debt 3 ($4,000, basis $800) is repaid in full; the net increase is $4,500.
    const figures = figured(
      [
        { box: "1", amount: 4500 },
        { box: "16", code: "E", amount: 4000 },
      ],
      {
        stockBasisAtStart: 0,
        loans: [note(1000, 0), note(5000, 200), note(4000, 800, { principalRepaid: 4000 })],
      },
    );
    expect(column(figures, "line23")).toEqual([224, 1076, 3200]);
    expect(column(figures, "line24")).toEqual([224, 1276, 4000]);
    expect(column(figures, "line25")).toEqual([undefined, undefined, 1]);
    expect(column(figures, "line34")).toEqual([0, 0, 0]);
    expect(column(figures, "line31")).toEqual([224, 1276, 0]);
    expect(figures.stock).toMatchObject({ line12: 4500, line15: 0 });
  });

  it("Example 3: a partial repayment, the note restored to its face first (::e-ex3)", () => {
    // A $1,000 note at $900 of basis; $950 repaid; the net increase is $300.
    const figures = figured(
      [
        { box: "1", amount: 300 },
        { box: "16", code: "E", amount: 950 },
      ],
      { stockBasisAtStart: 0, loans: [note(1000, 900)] },
    );
    expect(figures.loans[0]).toMatchObject({
      line19: 950,
      line20: 50,
      line23: 100,
      line24: 1000,
      line25: 1,
      line26: 950,
      line27: 50,
      line34: 0,
    });
    expect(figures.stock).toMatchObject({ line12: 100, line15: 200 });
  });

  it("Example 4: a distribution larger than the increase leaves no net increase (::e-ex4)", () => {
    const outcome = figureBasis(
      sCorp(
        [
          { box: "1", amount: 10000 },
          { box: "16", code: "D", amount: 11000 },
        ],
        { stockBasisAtStart: 0, loans: [note(10000, 8000)] },
      ),
    );
    const figures = figuredOf(outcome);
    expect(figures.debt).toMatchObject({ line23: 0, line31: 8000 });
    expect(figures.stock).toMatchObject({ line7: 0, line15: 0 });
    expect(figures.distributionOverBasis).toBe(1000);
  });

  it("Example 5: a smaller distribution leaves a $2,000 net increase, which restores the note (::e-ex5)", () => {
    const figures = figured(
      [
        { box: "1", amount: 10000 },
        { box: "16", code: "D", amount: 8000 },
      ],
      { stockBasisAtStart: 0, loans: [note(10000, 8000)] },
    );
    expect(figures.debt).toMatchObject({ line23: 2000, line31: 10000 });
    expect(figures.stock).toMatchObject({ line7: 2000, line12: 2000, line15: 0 });
  });

  it("Example 7: an open account's advances and repayments are netted; half the net repayment is income (::e-ex7)", () => {
    // $16,000 open account at $8,000 of basis; $4,000 repaid, $1,000 advanced; no net increase.
    const outcome = figureBasis(
      sCorp([{ box: "16", code: "E", amount: 4000 }], {
        stockBasisAtStart: 0,
        loans: [
          {
            kind: "open_account",
            balanceAtStart: 16000,
            debtBasisAtStart: 8000,
            newLoans: 1000,
            principalRepaid: 4000,
          },
        ],
      }),
    );
    const figures = figuredOf(outcome);
    expect(figures.loans[0]).toMatchObject({
      line17: 0,
      line19: 3000,
      line20: 13000,
      line25: 0.5,
      line26: 1500,
      line34: 1500,
    });
    expect(outcome.kind === "figured" && outcome.gaps.join(" ")).toContain("$1500 gain");
  });

  it("an open account above $25,000 at the end of the prior year is a formal note: no netting (::line-17::b01)", () => {
    const outcome = figureBasis(
      sCorp([{ box: "16", code: "E", amount: 10000 }], {
        stockBasisAtStart: 0,
        loans: [
          {
            kind: "open_account",
            balanceAtStart: 30000,
            debtBasisAtStart: 15000,
            newLoans: 10000,
            principalRepaid: 10000,
          },
        ],
      }),
    );
    const figures = figuredOf(outcome);
    expect(figures.loans[0]).toMatchObject({
      line17: 10000,
      line18: 40000,
      line19: 10000,
      line24: 25000,
      line25: 0.625,
      line26: 6250,
      line34: 3750,
    });
    expect(outcome.kind === "figured" && outcome.gaps.join(" ")).toContain("$3750 gain");
  });

  it("Example 8: a net advance of $15,000 on a $13,000 open account is line 17 (::e-ex8)", () => {
    // $13,000 open account at $8,000 of basis; $5,000 repaid, $20,000 advanced; no net increase.
    const figures = figured([{ box: "16", code: "E", amount: 5000 }], {
      stockBasisAtStart: 0,
      loans: [
        {
          kind: "open_account",
          balanceAtStart: 13000,
          debtBasisAtStart: 8000,
          newLoans: 20000,
          principalRepaid: 5000,
        },
      ],
    });
    expect(figures.loans[0]).toMatchObject({ line17: 15000, line18: 28000, line19: 0, line34: 0 });
  });

  it("an open account of exactly $25,000 is still netted, and the K-1's repayment does not replace the netted 0", () => {
    const figures = figured([{ box: "16", code: "E", amount: 10000 }], {
      stockBasisAtStart: 0,
      loans: [
        {
          kind: "open_account",
          balanceAtStart: 25000,
          debtBasisAtStart: 25000,
          newLoans: 10000,
          principalRepaid: 10000,
        },
      ],
    });
    expect(figures.loans[0]).toMatchObject({ line17: 0, line19: 0, line34: 0 });
  });
});

describe("The section 1.1367-1(g) election (DECISIONS.md 7203-1)", () => {
  const boxes: K1Box[] = [
    { box: "1", amount: -1000 },
    { box: "16", code: "C", amount: 800 },
  ];
  const holding = { stockBasisAtStart: 0, loans: [note(1000, 1000)] };

  it("without it, nondeductible expenses take the debt basis first (line 28) and the loss carries", () => {
    const figures = figured(boxes, holding);
    expect(figures.debt).toMatchObject({ line28: 800, line29: 200, line30: 200, line31: 0 });
    expect(figures.rows[0]).toMatchObject({ fromDebt: 200, carriedOut: 800 });
    expect(figures.nondeductibleCarryover).toBe(0);
  });

  it("with it, lines 8a to 8c are blank, the loss takes the debt basis, and the expenses carry", () => {
    const figures = figured(boxes, { ...holding, section1367Election: true });
    expect(figures.stock).toMatchObject({ line8a: 0, line9: 0, line13: 800, line15: 0 });
    expect(figures.debt).toMatchObject({ line28: 0, line29: 1000, line30: 1000, line31: 0 });
    expect(figures.rows[0]).toMatchObject({ fromDebt: 1000, carriedOut: 0 });
    expect(figures.nondeductibleCarryover).toBe(800);
  });

  it("with it, last year's carried expenses join line 13 and take the stock left after losses", () => {
    const figures = figured([{ box: "1", amount: -500 }], {
      stockBasisAtStart: 2000,
      section1367Election: true,
      carriedNondeductibleExpenses: 300,
    });
    expect(figures.stock).toMatchObject({ line10: 2000, line11: 500, line13: 300, line15: 1200 });
    expect(figures.nondeductibleCarryover).toBe(0);
  });
});

describe("The stock basis adjustments the owner gives (lines 3j, 3l, 3m, 8b, 8c, 13)", () => {
  it("adds 3j, 3l and 3m to line 4 and takes 8b and 8c off with 8a", () => {
    const figures = figured([{ box: "16", code: "C", amount: 100 }], {
      stockBasisAtStart: 1000,
      adjustments: {
        excessDepletion: 30,
        creditRecapture: 20,
        otherIncreases: 10,
        oilAndGasDepletion: 40,
        businessCreditReduction: 50,
        otherDecreases: 60,
      },
    });
    expect(figures.stock).toMatchObject({
      increases: { "3j": 30, "3l": 20, "3m": 10 },
      line4: 60,
      line8a: 100,
      line8b: 40,
      line8c: 50,
      line9: 190,
      line10: 870,
      line13: 60,
      line14: 60,
      line15: 810,
    });
  });

  it("waits for the credit's basis reduction when the K-1 has a business credit", () => {
    const credit: K1Box[] = [
      { box: "1", amount: -100 },
      { box: "13", code: "A", amount: 500 },
    ];
    expect(figureBasis(sCorp(credit, { stockBasisAtStart: 1000 })).kind).toBe("waiting");
    const stated = {
      stockBasisAtStart: 1000,
      adjustments: { businessCreditReduction: 0 },
    };
    expect(figureBasis(sCorp(credit, stated)).kind).toBe("figured");
  });
});

describe("Limits", () => {
  const boxes: K1Box[] = [
    { box: "1", amount: -9000 },
    { box: "8a", amount: -700 },
    { box: "12", code: "A", amount: 300 },
  ];
  const holding: Answers = {
    stockBasisAtStart: 2000,
    loans: [
      note(3000, 1000),
      note(2000, 2000),
      { kind: "open_account", balanceAtStart: 0, debtBasisAtStart: 0, newLoans: 500 },
    ],
  };
  const figures = figured(boxes, holding);

  it("column (c) is never more than line 10, nor column (d) more than line 29", () => {
    expect(figures.stock.line11).toBeLessThanOrEqual(figures.stock.line10);
    expect(figures.debt?.line30).toBeLessThanOrEqual(figures.debt?.line29 ?? 0);
  });

  it("each row's (a) plus (b) equals (c) plus (d) plus (e)", () => {
    for (const row of figures.rows) {
      expect(row.current + row.carriedIn).toBe(row.fromStock + row.fromDebt + row.carriedOut);
    }
  });

  it("column (d) of Part II is the sum of the loans, and each loan's line 30 follows its basis", () => {
    expect(figures.debt?.line30).toBe(3500);
    expect(column(figures, "line30")).toEqual([1000, 2000, 500]);
    expect(figures.debt?.line31).toBe(0);
  });

  it("a repayment larger than the balance cannot be right", () => {
    const outcome = figureBasis(
      sCorp([{ box: "16", code: "E", amount: 900 }], {
        stockBasisAtStart: 0,
        loans: [note(500, 500, { principalRepaid: 900 })],
      }),
    );
    expect(outcome.kind).toBe("unsupported");
  });

  it("a repayment on the K-1 with two loans and none stated waits for the split", () => {
    const outcome = figureBasis(
      sCorp([{ box: "16", code: "E", amount: 900 }], {
        stockBasisAtStart: 0,
        loans: [note(500, 500), note(800, 800)],
      }),
    );
    expect(outcome.kind).toBe("waiting");
  });
});
