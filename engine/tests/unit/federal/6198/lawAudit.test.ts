/*
 * Law audit findings of Form 6198 (docs/law-audit/forms/6198.md): who files
 * with a loss on lines 2a to 2c (6198-F1), and the K-1 items that Part I takes
 * on lines 2a, 3 and 4 (6198-F2, 6198-F3).
 */

import { describe, expect, it } from "vitest";
import type {
  AtRiskAmounts,
  BusinessFactValue,
  FarmFactValue,
  K1Box,
  K1FactValue,
  K1HoldingFactValue,
} from "../../../../src/facts/index.js";
import {
  atRiskLimit,
  figureK1Form6198,
  needsForm6198,
} from "../../../../src/federal/passThrough/atRisk.js";
import {
  itemsOf,
  priorYearItemsOf,
  type PassThroughEntity,
} from "../../../../src/federal/passThrough/items.js";
import { businessNeedsForm6198 } from "../../../../src/federal/schedule-c/atRisk.js";
import { farmNeedsForm6198 } from "../../../../src/federal/schedule-f/atRisk.js";

const CONTEXT = {
  filingStatus: "single" as const,
  otherBusinessLosses: { scheduleCLosses: 0, rentalLosses: 0, unknownKeys: [] },
};

const KEY = "k1.partnership.ridge";

const OWNER: K1HoldingFactValue = {
  materiallyParticipated: true,
  allInvestmentAtRisk: false,
  partnershipBasisAtStart: 200000,
};

const atRiskOf = (basis: number, form4797?: number): AtRiskAmounts => ({
  simplified: { adjustedBasisAtStart: basis },
  ...(form4797 === undefined ? {} : { dispositions: { form4797 } }),
});

function partnership(boxes: K1Box[], atRisk: AtRiskAmounts): PassThroughEntity {
  const k1 = {
    form: "1065",
    entityName: "Ridge Orchards LLC",
    entityEin: "00-0006198",
    partnerType: "general",
    boxes,
  } as K1FactValue;
  return {
    key: KEY,
    holdingKey: "k1.holding.ridge",
    form: "1065",
    name: k1.entityName,
    ein: k1.entityEin,
    k1,
    holding: OWNER,
    items: itemsOf(KEY, k1),
    priorYearItems: priorYearItemsOf(KEY, OWNER, "1065"),
    atRisk,
  };
}

const stage = (entity: PassThroughEntity) =>
  atRiskLimit([{ entity, items: entity.items }], CONTEXT).get(entity.key);

const amountsOf = (items: ReadonlyArray<{ type: string; amount?: number }>) =>
  items.map((item) => [item.type, item.amount]);

describe("6198-F1: a loss on lines 2a to 2c files Form 6198 with an ordinary profit", () => {
  const business = {
    activity: "Film production",
    allInvestmentAtRisk: false,
    atRisk: atRiskOf(5000, -5000),
  } as BusinessFactValue;
  const farm = {
    activity: "Cattle",
    allInvestmentAtRisk: false,
    atRisk: atRiskOf(5000, -5000),
  } as FarmFactValue;

  it("files for a business with a $1,000 profit and a $5,000 Form 4797 loss", () => {
    expect(businessNeedsForm6198(business, 1000)).toBe(true);
    expect(businessNeedsForm6198({ ...business, atRisk: atRiskOf(5000) }, 1000)).toBe(false);
  });

  it("files for a farm with the same amounts", () => {
    expect(farmNeedsForm6198(farm, 1000)).toBe(true);
    expect(farmNeedsForm6198({ ...farm, atRisk: atRiskOf(5000) }, 1000)).toBe(false);
  });

  it("files for a K-1 with a box 1 profit, and holds the stated line 2b loss as a gap when the limit reduces it", () => {
    const entity = partnership([{ box: "1", amount: 1000 }], atRiskOf(1000, -5000));
    expect(needsForm6198(entity, entity.items)).toBe(true);
    const outcome = stage(entity);
    expect(outcome?.kind).toBe("unsupported");
  });

  it("allows the K-1's profit when the amount at risk covers the line 2b loss", () => {
    const entity = partnership([{ box: "1", amount: 1000 }], atRiskOf(5000, -5000));
    const outcome = stage(entity);
    expect(outcome?.kind).toBe("applied");
    if (outcome?.kind !== "applied") return;
    expect(amountsOf(outcome.allowed)).toEqual([["ordinary_business_income", 1000]]);
  });
});

const NOTHING_AT_RISK = atRiskOf(0);

const applied = (entity: PassThroughEntity) => {
  const outcome = stage(entity);
  if (outcome?.kind !== "applied") throw new Error(`expected applied, got ${outcome?.kind}`);
  return { allowed: amountsOf(outcome.allowed), carried: amountsOf(outcome.carried) };
};

describe("6198-F2: a K-1's capital gains and losses go on line 2a", () => {
  it("holds back a $10,000 long-term capital loss with nothing at risk", () => {
    const entity = partnership([{ box: "9a", amount: -10000 }], NOTHING_AT_RISK);
    expect(needsForm6198(entity, entity.items)).toBe(true);
    const outcome = figureK1Form6198(entity, entity.items);
    expect(outcome.kind === "figured" && outcome.figures.partI.line2a).toBe(-10000);
    expect(applied(entity)).toEqual({
      allowed: [],
      carried: [["net_long_term_capital_gain", -10000]],
    });
  });

  it("lets a $4,000 capital gain from the activity carry $4,000 of a box 1 loss", () => {
    const entity = partnership(
      [
        { box: "1", amount: -10000 },
        { box: "9a", amount: 4000 },
      ],
      NOTHING_AT_RISK,
    );
    expect(applied(entity)).toEqual({
      allowed: [
        ["ordinary_business_income", -4000],
        ["net_long_term_capital_gain", 4000],
      ],
      carried: [["ordinary_business_income", -6000]],
    });
  });
});

describe("6198-F3: a K-1's other income goes on line 3, its other deductions on line 4", () => {
  it("lets $2,000 of royalties carry $2,000 of a box 1 loss", () => {
    const entity = partnership(
      [
        { box: "1", amount: -5000 },
        { box: "7", amount: 2000 },
      ],
      NOTHING_AT_RISK,
    );
    const outcome = figureK1Form6198(entity, entity.items);
    expect(outcome.kind === "figured" && outcome.figures.partI.line3).toBe(2000);
    expect(applied(entity).allowed).toEqual([
      ["ordinary_business_income", -2000],
      ["royalties", 2000],
    ]);
  });

  it("holds back a $2,000 charitable contribution with nothing at risk", () => {
    const entity = partnership([{ box: "13", code: "A", amount: 2000 }], NOTHING_AT_RISK);
    expect(needsForm6198(entity, entity.items)).toBe(true);
    const outcome = figureK1Form6198(entity, entity.items);
    expect(outcome.kind === "figured" && outcome.figures.partI.line4).toBe(-2000);
    expect(applied(entity)).toEqual({
      allowed: [],
      carried: [["charitable_contribution", 2000]],
    });
  });
});
