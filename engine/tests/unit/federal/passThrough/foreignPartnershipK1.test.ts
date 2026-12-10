/*
 * Schedule K-1 (Form 8865) in the pass-through layers: its boxes are the Form
 * 1065 K-1's (irs-8865-inst-2025::sec::item-a2::b02), so its items, limits and
 * routes are the partnership's. Its face prints no share of liabilities, so
 * the Partner's Basis Worksheet asks the holding for both ends of the year.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipK1FactKey,
  makePartnershipK1FactKey,
  type ForeignPartnershipK1FactValue,
  type K1Box,
  type K1HoldingFactValue,
} from "../../../../src/facts/index.js";
import { itemsOf, type PassThroughEntity } from "../../../../src/federal/passThrough/items.js";
import { basisLimit, type LimitContext } from "../../../../src/federal/passThrough/limits.js";
import { figurePartnerBasis } from "../../../../src/federal/passThrough/partnerBasis.js";
import { routeEntities } from "../../../../src/federal/passThrough/routing.js";

const CONTEXT: LimitContext = {
  filingStatus: "single",
  otherBusinessLosses: { scheduleCLosses: 0, rentalLosses: 0, unknownKeys: [] },
  passiveRentals: { part4: [], part5: [], waitingKeys: [] },
};

const OWNER: K1HoldingFactValue = {
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 10000,
};

function foreignPartnership(boxes: K1Box[], holding: K1HoldingFactValue): PassThroughEntity {
  const k1: ForeignPartnershipK1FactValue = {
    form: "8865",
    entityName: "Corvana KG",
    entityEin: "",
    referenceId: "CORVANA1",
    boxes,
  };
  const key = makeForeignPartnershipK1FactKey("corvana");
  return {
    key,
    holdingKey: "k1.holding.corvana",
    form: "8865",
    name: k1.entityName,
    ein: k1.entityEin,
    k1,
    holding,
    items: itemsOf(key, k1),
    priorYearItems: [],
  };
}

const basisOutcome = (entity: PassThroughEntity) =>
  basisLimit([{ entity, items: entity.items }], CONTEXT).get(entity.key);

describe("Schedule K-1 (Form 8865) in the pass-through layers", () => {
  it("turns each box into the item the same box of a Form 1065 K-1 gives", () => {
    const boxes: K1Box[] = [
      { box: "1", amount: 4000 },
      { box: "5", amount: 120 },
      { box: "9a", amount: 800 },
      { box: "20", code: "Z" },
    ];
    const foreign = itemsOf(makeForeignPartnershipK1FactKey("x"), {
      form: "8865",
      entityName: "X",
      entityEin: "",
      boxes,
    });
    const domestic = itemsOf(makePartnershipK1FactKey("x"), {
      form: "1065",
      entityName: "X",
      entityEin: "",
      boxes,
    });
    const shape = (items: typeof foreign) => items.map(({ entityKey: _, ...rest }) => rest);
    expect(shape(foreign)).toEqual(shape(domestic));
  });

  it("routes income of a material participant to Schedule E Part II", () => {
    const entity = foreignPartnership([{ box: "1", amount: 4000 }], OWNER);
    const [routed] = routeEntities([entity], CONTEXT);
    expect(routed.kind).toBe("routed");
  });

  it("asks the holding for the share of liabilities when the worksheet runs", () => {
    const entity = foreignPartnership([{ box: "1", amount: -3000 }], OWNER);
    expect(basisOutcome(entity)).toEqual({ kind: "waiting", factKeys: [entity.holdingKey] });
  });

  it("figures the worksheet with the holding's liabilities: an increase adds to the basis", () => {
    const entity = foreignPartnership([{ box: "1", amount: -12000 }], {
      ...OWNER,
      foreignLiabilitiesAtStart: { recourse: 1000 },
      foreignLiabilitiesAtEnd: { recourse: 3000 },
    });
    const figured = figurePartnerBasis(entity);
    expect(figured.kind).toBe("figured");
    if (figured.kind === "figured") {
      expect(figured.figures.lines.line3e).toBe(2000);
      expect(figured.figures.lines.line18).toBe(0);
    }
  });

  it("takes an empty answer at both ends as no share of liabilities", () => {
    const entity = foreignPartnership([{ box: "1", amount: -3000 }], {
      ...OWNER,
      foreignLiabilitiesAtStart: {},
      foreignLiabilitiesAtEnd: {},
    });
    expect(basisOutcome(entity)).toMatchObject({ kind: "applied", carried: [] });
  });

  it("does not ask for liabilities when nothing is limited", () => {
    const entity = foreignPartnership([{ box: "1", amount: 4000 }], {
      materiallyParticipated: true,
    });
    expect(basisOutcome(entity)?.kind).toBe("applied");
  });
});
