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
