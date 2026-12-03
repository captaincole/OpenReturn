/*
 * A partnership K-1's passive net income that is recharacterized as
 * nonpassive (law audit 8582-F1). "If you rent property to a trade or business
 * activity in which you materially participated, net rental income from the
 * property is treated as nonpassive income" (irs-pub-925-2025::sec::rental-of-property-to::b01),
 * also "through a partnership" (irs-8582-inst-2025::sec::recharacterization-of-passive-income::b01);
 * "If the result is net income, don't enter any of the income or losses from
 * the activity or property on Form 8582" (irs-pub-925-2025::sec::disclosure-requirement::b05).
 *
 * The finding's example on the juilin return (wages $380,000): an LLC that
 * owns the building her consulting practice rents gives her $30,000 of rental
 * income (box 2), and her rental house has a $30,000 loss with no active
 * participation (Form 8582 Part V, no special allowance). The income is
 * nonpassive, so it frees none of the house's loss.
 */

import { describe, expect, it } from "vitest";
import {
  isRentalFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type K1HoldingFactValue,
  type K1NetIncomeSource,
  type PartnershipK1FactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { PassThroughEntity } from "../../../../src/federal/passThrough/items.js";
import { itemsOf, priorYearItemsOf } from "../../../../src/federal/passThrough/items.js";
import { recharacterizationOf } from "../../../../src/federal/passThrough/recharacterization.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { juilinScenario as base } from "../../../scenarios/synthetic/juilin/index.js";

const BUILDING_ID = "harbor-building";

const buildingK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Harbor Building LLC",
  entityEin: "00-0008582",
  partnerType: "general",
  boxes: [{ box: "2", amount: 30000 }],
};

const holding = (netIncomeSource?: K1NetIncomeSource): K1HoldingFactValue => ({
  owner: "taxpayer",
  materiallyParticipated: false,
  realEstateProfessional: false,
  activelyParticipated: false,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 100000,
  netIncomeSource,
});

const k1Row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "k1",
  key,
  value,
});

/* The house loses $30,000, with no active participation: a Part V activity. */
const losingHouse = (fact: TaxFactRow): TaxFactRow => {
  const value = fact.value as RentalFactValue;
  return isRentalFactKey(fact.key) && value.propertyType === "single_family"
    ? {
        ...fact,
        value: {
          ...value,
          rentsReceived: 0,
          expenses: { repairs: 30000 },
          activeParticipation: false,
        },
      }
    : fact;
};

function evaluate(netIncomeSource?: K1NetIncomeSource) {
  const facts = [
    ...base.facts.map(losingHouse),
    k1Row(makePartnershipK1FactKey(BUILDING_ID), buildingK1),
    k1Row(makeK1HoldingFactKey(BUILDING_ID), holding(netIncomeSource)),
  ];
  const result = evaluateScenario({
    filing: { id: "recharacterization-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
  });
  const value = (fieldId: string) => {
    const found = result.forms
      .get(fieldId.split(".")[0])
      ?.fields.find((entry) => entry.fieldId === fieldId)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, pending: pendingInputs(result).pendingFacts };
}

const HOUSE_LINE_21 = "schedule-e.0.line.21_income_or_loss_a";
const HOUSE_LINE_22 = "schedule-e.0.line.22_deductible_loss_a";

describe("rental income from a building rented to the owner's own business", () => {
  it("is nonpassive: off Form 8582, column (k), and the house's loss stays unallowed", () => {
    const run = evaluate("rental_to_nonpassive_activity");
    expect(run.value(HOUSE_LINE_21)).toBe(-30000);
    expect(run.value("form-8582.0.line.3_combined")).toBe(-30000);
    expect(run.value(HOUSE_LINE_22)).toBe(0);
    expect(run.value("form-8582.1.part5.row_2_name")).toBeUndefined();
    expect(run.value("schedule-e.1.line.28_row_b_col_k_nonpassive_income")).toBe(30000);
    expect(run.value("schedule-e.1.line.28_row_b_col_h_passive_income")).toBeUndefined();
  });

  it("with no such source, is passive income in Part V and frees the house's loss", () => {
    const run = evaluate("none");
    expect(run.value("form-8582.0.line.3_combined")).toBe(0);
    expect(run.value(HOUSE_LINE_22)).toBe(30000);
    expect(run.value("schedule-e.1.line.28_row_b_col_h_passive_income")).toBe(30000);
  });

  it("asks for the source while the answer is missing", () => {
    expect(evaluate(undefined).pending).toContain(makeK1HoldingFactKey(BUILDING_ID));
  });
});

describe("recharacterizationOf", () => {
  const entity = (boxes: PartnershipK1FactValue["boxes"], answers: K1HoldingFactValue) => {
    const key = makePartnershipK1FactKey("x");
    const k1 = { ...buildingK1, boxes };
    return {
      key,
      holdingKey: makeK1HoldingFactKey("x"),
      form: "1065",
      name: k1.entityName,
      ein: k1.entityEin,
      k1,
      holding: answers,
      items: itemsOf(key, k1),
      priorYearItems: priorYearItemsOf(key, answers, "1065"),
    } as PassThroughEntity;
  };
  const decide = (boxes: PartnershipK1FactValue["boxes"], answers: K1HoldingFactValue) => {
    const owner = entity(boxes, answers);
    return recharacterizationOf(owner, owner.items).kind;
  };

  it("leaves a net loss passive, whatever the source", () => {
    expect(decide([{ box: "2", amount: -5000 }], holding("rental_to_nonpassive_activity"))).toBe(
      "passive",
    );
    expect(decide([{ box: "2", amount: -5000 }], holding(undefined))).toBe("passive");
  });

  it("makes a significant participation activity's net income nonpassive (one such activity)", () => {
    expect(decide([{ box: "1", amount: 8000 }], holding("significant_participation"))).toBe(
      "nonpassive",
    );
  });

  it("reports a source that does not fit the activity, equity-financed lending, and a carried loss", () => {
    expect(decide([{ box: "1", amount: 8000 }], holding("nondepreciable_rental"))).toBe(
      "unsupported",
    );
    expect(decide([{ box: "1", amount: 8000 }], holding("equity_financed_lending"))).toBe(
      "unsupported",
    );
    const carried = { ...holding("nondepreciable_rental"), carriedLosses: { passive: 2000 } };
    expect(decide([{ box: "2", amount: 8000 }], carried)).toBe("unsupported");
  });

  it("is passive when the carried loss covers the income", () => {
    const carried = { ...holding(undefined), carriedLosses: { passive: 8000 } };
    expect(decide([{ box: "2", amount: 8000 }], carried)).toBe("passive");
  });
});
