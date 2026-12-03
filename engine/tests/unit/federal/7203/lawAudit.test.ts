/*
 * The law audit's findings on Form 7203 (docs/law-audit/fixes/7203.md): each
 * dollar example of a finding, run through the basis computation.
 */

import { describe, expect, it } from "vitest";
import type {
  K1Box,
  K1FactValue,
  K1HoldingFactValue,
  StockBasisAnswers,
} from "../../../../src/facts/index.js";
import {
  figureBasis,
  figureDisposalBasis,
  type BasisFigures,
  type BasisOutcome,
} from "../../../../src/federal/passThrough/basis.js";
import {
  itemsOf,
  priorYearItemsOf,
  type PassThroughEntity,
} from "../../../../src/federal/passThrough/items.js";

const ANSWERS_KEY = "stock_basis.k1.s_corporation.s";

interface Case {
  boxes: K1Box[];
  holding?: K1HoldingFactValue;
  answers?: StockBasisAnswers;
  k1?: Partial<K1FactValue>;
}

function sCorp({ boxes, holding = {}, answers, k1: extra = {} }: Case): PassThroughEntity {
  const k1 = {
    form: "1120-S",
    entityName: "Corporation S",
    entityEin: "00-0000002",
    boxes,
    ...extra,
  } as K1FactValue;
  return {
    key: "k1.s_corporation.s",
    holdingKey: "k1.holding.s",
    form: "1120-S",
    name: k1.entityName,
    ein: k1.entityEin,
    k1,
    holding,
    stockBasis: answers,
    items: itemsOf("k1.s_corporation.s", k1),
    priorYearItems: priorYearItemsOf("k1.s_corporation.s", holding),
  };
}

function figuredOf(outcome: BasisOutcome): BasisFigures {
  if (outcome.kind !== "figured") throw new Error(`not figured: ${JSON.stringify(outcome)}`);
  return outcome.figures;
}

const allowed = (figures: BasisFigures) =>
  figures.rows.reduce((total, row) => total + row.fromStock + row.fromDebt, 0);

const LOSS: K1Box = { box: "1", amount: -10000 };

describe("7203-F2: depletion and investment credit property ask for their lines", () => {
  it("box 17 code R waits for the oil and gas depletion claimed (line 8b)", () => {
    const boxes: K1Box[] = [LOSS, { box: "17", code: "R" }];
    const waiting = figureBasis(sCorp({ boxes, holding: { stockBasisAtStart: 10000 } }));
    expect(waiting).toEqual({ kind: "waiting", factKeys: [ANSWERS_KEY] });
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes,
          holding: { stockBasisAtStart: 10000 },
          answers: { adjustments: { oilAndGasDepletion: 3000 } },
        }),
      ),
    );
    expect(figures.stock).toMatchObject({ line8b: 3000, line9: 3000, line10: 7000 });
    expect(allowed(figures)).toBe(7000);
  });

  it("box 15 code C waits for the excess depletion (line 3j)", () => {
    const boxes: K1Box[] = [LOSS, { box: "15", code: "C", amount: 2500 }];
    expect(figureBasis(sCorp({ boxes, holding: { stockBasisAtStart: 8000 } })).kind).toBe(
      "waiting",
    );
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes,
          holding: { stockBasisAtStart: 8000 },
          answers: { adjustments: { excessDepletion: 2000 } },
        }),
      ),
    );
    expect(figures.stock).toMatchObject({ line4: 2000, line10: 10000 });
    expect(allowed(figures)).toBe(10000);
  });

  it("box 17 code D (energy property for Form 3468) waits for the credit's basis reduction (line 8c)", () => {
    const boxes: K1Box[] = [LOSS, { box: "17", code: "D" }];
    expect(figureBasis(sCorp({ boxes, holding: { stockBasisAtStart: 10000 } })).kind).toBe(
      "waiting",
    );
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes,
          holding: { stockBasisAtStart: 10000 },
          answers: { adjustments: { businessCreditReduction: 2000 } },
        }),
      ),
    );
    expect(figures.stock).toMatchObject({ line8c: 2000, line10: 8000, line15: 0 });
    expect(allowed(figures)).toBe(8000);
  });
});

describe("7203-F3: a box 16 amount printed only on a statement is the owner's stated amount", () => {
  const distribution: K1Box[] = [LOSS, { box: "16", code: "D" }];

  it("waits for a statement-only distribution instead of reading it as 0", () => {
    const outcome = figureBasis(
      sCorp({ boxes: distribution, holding: { stockBasisAtStart: 10000 } }),
    );
    expect(outcome).toEqual({ kind: "waiting", factKeys: [ANSWERS_KEY] });
  });

  it("takes the stated distribution on line 6: no loss allowed, $5,000 above basis", () => {
    const outcome = figureBasis(
      sCorp({
        boxes: distribution,
        holding: { stockBasisAtStart: 10000 },
        answers: { statementAmounts: [{ box: "16", code: "D", amount: 15000 }] },
      }),
    );
    const figures = figuredOf(outcome);
    expect(figures.stock).toMatchObject({ line6: 15000, line7: 0, line10: 0 });
    expect(allowed(figures)).toBe(0);
    expect(figures.distributionOverBasis).toBe(5000);
  });

  it("takes a stated nondeductible expense on line 8a", () => {
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes: [LOSS, { box: "16", code: "C" }],
          holding: { stockBasisAtStart: 10000 },
          answers: { statementAmounts: [{ box: "16", code: "C", amount: 4000 }] },
        }),
      ),
    );
    expect(figures.stock).toMatchObject({ line8a: 4000, line10: 6000 });
    expect(allowed(figures)).toBe(6000);
  });
});

describe("7203-F4: loans on Schedule K-1 item I ask for Part II", () => {
  const k1 = { loansAtStart: 20000, loansAtEnd: 20000 };
  const boxes: K1Box[] = [{ box: "1", amount: -15000 }];

  it("waits for the loans instead of leaving Part II out", () => {
    const outcome = figureBasis(sCorp({ boxes, holding: { stockBasisAtStart: 0 }, k1 }));
    expect(outcome).toEqual({ kind: "waiting", factKeys: [ANSWERS_KEY] });
  });

  it("allows the loss from the debt basis once the loan is stated", () => {
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes,
          holding: { stockBasisAtStart: 0 },
          k1,
          answers: {
            loans: [{ kind: "formal_note", balanceAtStart: 20000, debtBasisAtStart: 20000 }],
          },
        }),
      ),
    );
    expect(figures.debt).toMatchObject({ line16: 20000, line30: 15000, line31: 5000 });
    expect(allowed(figures)).toBe(15000);
  });

  it("an owner who states no loans on the holding is believed", () => {
    const outcome = figureBasis(
      sCorp({ boxes, holding: { stockBasisAtStart: 0, loanBalanceAtStart: 0 }, k1 }),
    );
    expect(outcome.kind).toBe("figured");
  });
});

describe("7203-F5: Schedule K-3 attached asks for the CFC inclusions (line 3i)", () => {
  const k1 = { scheduleK3Attached: true };

  it("waits for the inclusions", () => {
    const outcome = figureBasis(sCorp({ boxes: [LOSS], holding: { stockBasisAtStart: 0 }, k1 }));
    expect(outcome).toEqual({ kind: "waiting", factKeys: [ANSWERS_KEY] });
  });

  it("adds a $10,000 inclusion to line 3i, which allows the $10,000 loss", () => {
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes: [LOSS],
          holding: { stockBasisAtStart: 0 },
          k1,
          answers: { adjustments: { cfcInclusions: 10000 } },
        }),
      ),
    );
    expect(figures.stock.increases["3i"]).toBe(10000);
    expect(figures.stock.line10).toBe(10000);
    expect(allowed(figures)).toBe(10000);
  });

  it("an inclusion of 0 is an answer", () => {
    const outcome = figureBasis(
      sCorp({
        boxes: [LOSS],
        holding: { stockBasisAtStart: 0 },
        k1,
        answers: { adjustments: { cfcInclusions: 0 } },
      }),
    );
    expect(outcome.kind).toBe("figured");
  });
});

const HOLDING_KEY = "k1.holding.s";

describe("7203-F1: a disposal of part of the stock files two forms", () => {
  /*
   * 26 CFR 1.1377-1(c) Example 1 on 2025's calendar: 100 shares held through
   * July 24 (day 205), 50 for the other 160 days. The 50 shares sold take 50 x
   * 205 of the 100 x 205 + 50 x 160 share-days: $102,500 of $285,000.
   */
  const sale = {
    boxes: [
      { box: "1", amount: 285000 },
      { box: "16", code: "D", amount: 3000 },
    ],
    k1: { sharesAtStart: 100, sharesAtEnd: 50 },
  };
  const disposal = { date: "2025-07-24", basisAtStart: 5000, distributions: 1000 };

  it("waits for the disposal answers", () => {
    const outcome = figureBasis(sCorp({ ...sale, holding: { stockBasisAtStart: 10000 } }));
    expect(outcome).toEqual({ kind: "waiting", factKeys: [HOLDING_KEY] });
  });

  it("the first form: the shares sold, their part of the items to the day of the sale", () => {
    const holding = { stockBasisAtStart: 10000, partialDisposal: disposal };
    const first = figuredOf(figureDisposalBasis(sCorp({ ...sale, holding })));
    expect(first.stock).toMatchObject({
      line1: 5000,
      increases: { "3a": 102500 },
      line5: 107500,
      line6: 1000,
      line10: 106500,
      line15: 106500,
    });
    expect(first.debt).toBeUndefined();
  });

  it("the second form: every share to the year end, the shares sold taken off line 13", () => {
    const holding = { stockBasisAtStart: 10000, partialDisposal: disposal };
    const year = figuredOf(figureBasis(sCorp({ ...sale, holding })));
    expect(year.stock).toMatchObject({
      line1: 10000,
      increases: { "3a": 285000 },
      line6: 3000,
      line10: 292000,
      line13: 106500,
      line15: 185500,
    });
  });

  it("no other items: the $10,000 basis splits $5,000 sold and $5,000 kept", () => {
    const holding = {
      stockBasisAtStart: 10000,
      partialDisposal: { date: "2025-06-30", basisAtStart: 5000, distributions: 0 },
    };
    const entity = sCorp({ boxes: [], holding, k1: sale.k1 });
    expect(figuredOf(figureDisposalBasis(entity)).stock.line15).toBe(5000);
    expect(figuredOf(figureBasis(entity)).stock).toMatchObject({ line13: 5000, line15: 5000 });
  });

  it("a loss of the shares kept cannot use the basis of the shares sold (DECISIONS.md 7203-2)", () => {
    /*
     * 200 shares, 100 sold on July 1 (day 182): they take 18,200 of 54,700
     * share-days of a $12,000 loss, $3,993, all covered by their $10,000. The
     * shares kept have no basis, so their $8,007 carries; read literally, line
     * 10 of $10,000 would allow all $10,000.
     */
    const holding = {
      stockBasisAtStart: 10000,
      partialDisposal: { date: "2025-07-01", basisAtStart: 10000, distributions: 0 },
    };
    const entity = sCorp({
      boxes: [{ box: "1", amount: -12000 }],
      holding,
      k1: { sharesAtStart: 200, sharesAtEnd: 100 },
    });
    expect(figuredOf(figureDisposalBasis(entity)).stock).toMatchObject({
      line11: 3993,
      line15: 6007,
    });
    const year = figuredOf(figureBasis(entity));
    expect(allowed(year)).toBe(3993);
    expect(year.rows[0].carriedOut).toBe(8007);
    expect(year.stock).toMatchObject({ line10: 10000, line11: 3993, line13: 6007, line15: 0 });
  });
});

describe("7203-F1, F18: a disposal of all of the stock", () => {
  const boxes: K1Box[] = [{ box: "1", amount: -5000 }];
  const sold = { stockBasisAtStart: 1000, disposedOfEntirely: true };

  it("asks whether the stock went to a spouse when a loss is above the basis", () => {
    expect(figureBasis(sCorp({ boxes, holding: sold }))).toEqual({
      kind: "waiting",
      factKeys: [HOLDING_KEY],
    });
  });

  it("a sale: the $4,000 the basis does not cover is lost, not carried (column (e) empty)", () => {
    const figures = figuredOf(
      figureBasis(sCorp({ boxes, holding: { ...sold, disposedToSpouse: false } })),
    );
    expect(allowed(figures)).toBe(1000);
    expect(figures.rows[0].carriedOut).toBe(0);
  });

  it("a transfer to a spouse (section 1041(a)): the $4,000 carries to the spouse", () => {
    const figures = figuredOf(
      figureBasis(sCorp({ boxes, holding: { ...sold, disposedToSpouse: true } })),
    );
    expect(figures.rows[0].carriedOut).toBe(4000);
  });

  it("item H with no shares at the end is a disposal of all of the stock", () => {
    const figures = figuredOf(
      figureBasis(
        sCorp({
          boxes,
          holding: { stockBasisAtStart: 1000, disposedToSpouse: false },
          k1: { sharesAtStart: 100, sharesAtEnd: 0 },
        }),
      ),
    );
    expect(figures.rows[0].carriedOut).toBe(0);
  });

  it("a final K-1 asks whether the stock is gone; still held, the loss carries", () => {
    const k1 = { finalK1: true };
    expect(figureBasis(sCorp({ boxes, holding: { stockBasisAtStart: 1000 }, k1 }))).toEqual({
      kind: "waiting",
      factKeys: [HOLDING_KEY],
    });
    const held = figuredOf(
      figureBasis(
        sCorp({ boxes, holding: { stockBasisAtStart: 1000, disposedOfEntirely: false }, k1 }),
      ),
    );
    expect(held.rows[0].carriedOut).toBe(4000);
  });
});
