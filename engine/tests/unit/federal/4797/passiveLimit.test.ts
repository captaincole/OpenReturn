/*
 * Form 4797 with Form 8582's allowed loss (passiveLimit.ts): a passive rental's
 * loss on line 2 or 10 is entered as Form 8582 allows it, marked "PAL"
 * (irs-8582-inst-2025::sec::how-to-report-allowed-losses::b05). The pure rule
 * first, then whole returns from the made-up taxpayer mierin.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessPropertySaleFactKey,
  makeRentalFactKey,
  type BusinessPropertySaleFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { allowedProperties } from "../../../../src/federal/4797/passiveLimit.js";
import type { PlacedProperty } from "../../../../src/federal/4797/properties.js";
import type { LossAllocation } from "../../../../src/federal/8582/allocation.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionsWithPreparerStyle } from "../../../helpers/preparer.js";
import { mierinScenario } from "../../../scenarios/synthetic/mierin/index.js";

const CONDO = makeRentalFactKey("gulfview-condo");
const COTTAGE = makeRentalFactKey("heron-cottage");

const row = (description: string, gainOrLoss: number) => ({
  description,
  dateAcquired: "2019-01-02",
  dateSold: "2025-06-30",
  grossSalesPrice: 0,
  costPlusExpense: 0,
  gainOrLoss,
});

const partI = (description: string, gainOrLoss: number): PlacedProperty => ({
  part: "part_i",
  row: row(description, gainOrLoss),
});

const partII = (description: string, gainOrLoss: number): PlacedProperty => ({
  part: "part_ii",
  row: row(description, gainOrLoss),
});

const gainOrLossOf = (properties: PlacedProperty[] | string) =>
  typeof properties === "string"
    ? properties
    : properties.map((each) => (each.part === "part_iii" ? undefined : each.row.gainOrLoss));

/* Mierin's Form 8582: Part IX for the condo (three forms) and for the cottage (Schedule E and Part I). */
const MIERIN_ALLOCATION = {
  part7: [],
  part8: [],
  part9: [
    {
      factKey: CONDO,
      name: "Condo",
      blocks: [
        { form: "schedule", unallowed: 6285 },
        { form: "form4797_part_i", unallowed: 786 },
        { form: "form4797_part_ii", unallowed: 419 },
      ],
    },
    {
      factKey: COTTAGE,
      name: "Cottage",
      blocks: [
        { form: "schedule", unallowed: 0 },
        { form: "form4797_part_i", unallowed: 1310 },
      ],
    },
  ],
} as unknown as LossAllocation;

describe("allowedProperties", () => {
  it("leaves a loss in full when Parts VIII and IX do not list the activity", () => {
    const properties = [partI("Furniture", -1500)];
    const allocation = { part7: [], part8: [] } as LossAllocation;
    expect(allowedProperties(properties, [CONDO], allocation)).toEqual(properties);
  });

  it("enters the allowed part of a loss, marked PAL", () => {
    const allowed = allowedProperties(
      [partI("Furniture", -1500), partII("Television", -800)],
      [CONDO, CONDO],
      MIERIN_ALLOCATION,
    );
    expect(gainOrLossOf(allowed)).toEqual([-714, -381]);
    expect(typeof allowed !== "string" && allowed[0].part === "part_i" && allowed[0].row).toEqual(
      expect.objectContaining({ description: "PAL Furniture" }),
    );
  });

  it("enters 0 when none of the loss is allowed (Part VIII with the whole loss on Form 4797)", () => {
    const allocation = {
      part7: [],
      part8: [{ factKey: CONDO, unallowed: 2300, lossForm: "form4797_part_i" }],
    } as unknown as LossAllocation;
    const allowed = allowedProperties(
      [partI("Furniture", -1500), partI("Sofa", -800)],
      [CONDO, CONDO],
      allocation,
    );
    expect(gainOrLossOf(allowed)).toEqual([0, 0]);
  });

  it("shares one part's unallowed loss among its rows by ratio, the last the remainder", () => {
    const allocation = {
      part7: [],
      part8: [{ factKey: CONDO, unallowed: 1000, lossForm: "form4797_part_i" }],
    } as unknown as LossAllocation;
    const allowed = allowedProperties(
      [partI("Furniture", -1500), partI("Sofa", -500)],
      [CONDO, CONDO],
      allocation,
    );
    // 1,500 / 2,000 = 0.75000 of 1,000 = 750; the sofa takes 250.
    expect(gainOrLossOf(allowed)).toEqual([-750, -250]);
  });

  it("limits two activities apart, and leaves a nonpassive row and a gain alone", () => {
    const allowed = allowedProperties(
      [
        partI("Condo furniture", -1500),
        partII("Condo television", -800),
        partI("Cottage furniture", -3000),
        partI("Shop truck", -400),
        partI("Condo lamp", 100),
      ],
      [CONDO, CONDO, COTTAGE, undefined, undefined],
      MIERIN_ALLOCATION,
    );
    expect(gainOrLossOf(allowed)).toEqual([-714, -381, -1690, -400, 100]);
  });

  it("is a gap when the unallowed loss is more than the rows' losses", () => {
    const allocation = {
      part7: [],
      part8: [{ factKey: CONDO, unallowed: 2000, lossForm: "form4797_part_i" }],
    } as unknown as LossAllocation;
    const allowed = allowedProperties([partI("Furniture", -1500)], [CONDO], allocation);
    expect(allowed).toEqual(expect.stringContaining("Form 4797 Part I"));
  });
});

/* mierin's return, with the facts changed. */
function evaluate(change: (facts: TaxFactRow[]) => TaxFactRow[]) {
  const scenario = mierinScenario;
  const evaluated = evaluateScenario({
    filing: { id: scenario.name, taxYear: scenario.taxYear },
    facts: change(scenario.facts),
    decisions: decisionsWithPreparerStyle(scenario),
  });
  const field = (formId: string, fieldId: string) =>
    evaluated.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${fieldId}`)
      ?.result;
  const value = (formId: string, fieldId: string) => {
    const result = field(formId, fieldId);
    return result?.ok ? result.value : undefined;
  };
  return { field, value };
}

const withRental =
  (key: string, change: (value: RentalFactValue) => RentalFactValue) => (facts: TaxFactRow[]) =>
    facts.map((fact) =>
      fact.key === key ? { ...fact, value: change(fact.value as RentalFactValue) } : fact,
    );

const LINE_2_G = "0.line.2_row1_col_g";
const LINE_10_G = "0.line.10_row1_col_g";
const LINE_7 = "0.line.7_net_section_1231_gain_loss";
const LINE_18B = "0.line.18b_redetermined_ordinary_gain_loss";

describe("Form 4797 on mierin's return", () => {
  it("takes Part IX column (e) for each form, two activities", () => {
    const run = evaluate((facts) => facts);
    expect(run.value("form-4797", LINE_2_G)).toBe(-714);
    expect(run.value("form-4797", "0.line.2_row2_col_g")).toBe(-1690);
    expect(run.value("form-4797", LINE_10_G)).toBe(-381);
    expect(run.value("form-4797", "0.line.2_row1_col_a")).toBe("PAL Condo furniture");
    expect(run.value("form-4797", LINE_7)).toBe(-2404);
    expect(run.value("form-4797", LINE_18B)).toBe(-785);
    expect(run.value("schedule-1", "0.line.4")).toBe(-785);
    expect(run.value("schedule-1", "0.line.10")).toBe(0);
    expect(run.value("form-1040", "line.11a")).toBe(142000);
  });

  it("enters each loss in full when line 3 is income", () => {
    // The duplex's profit of 26,000 covers every loss: line 3 is income (how-to-report-allowed-losses::b01).
    const run = evaluate(
      withRental(makeRentalFactKey("palmetto-duplex"), (value) => ({
        ...value,
        rentsReceived: 50000,
      })),
    );
    expect(run.value("form-4797", LINE_2_G)).toBe(-1500);
    expect(run.value("form-4797", "0.line.2_row1_col_a")).toBe("Condo furniture");
    expect(run.value("form-4797", LINE_10_G)).toBe(-800);
    // Line 17: −800 (line 10) − 4,500 (line 11) + 2,000 (line 13).
    expect(run.value("form-4797", LINE_18B)).toBe(-3300);
  });

  it("enters 0 when no passive income allows any of the loss", () => {
    // Only the condo: line 11 is 0, so its whole loss is unallowed.
    const run = evaluate((facts) =>
      facts.filter(
        (fact) =>
          ![makeRentalFactKey("palmetto-duplex"), COTTAGE].includes(fact.key) &&
          ![
            makeBusinessPropertySaleFactKey("duplex-washer-dryer"),
            makeBusinessPropertySaleFactKey("cottage-furniture"),
          ].includes(fact.key),
      ),
    );
    expect(run.value("form-4797", LINE_2_G)).toBe(0);
    expect(run.value("form-4797", LINE_10_G)).toBe(0);
    expect(run.value("form-4797", LINE_18B)).toBe(0);
    expect(run.value("schedule-1", "0.line.4")).toBe(0);
  });

  it("is Form 8582's gap while line 6 is one (Part II with a Form 4797 amount)", () => {
    // The condo with active participation: Part IV has a loss, so Part II reads line 6.
    const run = evaluate(
      withRental(CONDO, (value) => ({
        ...value,
        activeParticipation: true,
        activeParticipationWhenLossArose: true,
      })),
    );
    const line7 = run.field("form-4797", LINE_7);
    expect(line7).toMatchObject({ ok: false, unsupported: true });
    expect((line7 as { reason: string }).reason).toContain("Form 8582:");
    expect(run.field("schedule-1", "0.line.4")).toMatchObject({ ok: false, unsupported: true });
  });

  it("is a gap when the allowed loss could turn line 7 into a gain", () => {
    const land: BusinessPropertySaleFactValue = {
      description: "Vacant lot",
      kind: "land",
      dateAcquired: "2015-05-01",
      dateSold: "2025-07-01",
      grossSalesPrice: 30000,
      costOrOtherBasis: 26000,
      businessId: "none",
    };
    const run = evaluate((facts) => {
      const template = facts.find((fact) => fact.key.startsWith("business_property_sale."))!;
      const sale = { ...template, key: makeBusinessPropertySaleFactKey("lot"), value: land };
      return [...facts, sale];
    });
    const line7 = run.field("form-4797", LINE_7);
    expect(line7).toMatchObject({ ok: false, unsupported: true });
    expect((line7 as { reason: string }).reason).toContain("line 7 can be a gain");
  });
});
