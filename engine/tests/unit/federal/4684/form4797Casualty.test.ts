/*
 * Source: Form 4797 lines 3, 14, 17, 18a and 18b with Form 4684 Section B
 * (irs-4797-inst-2025::sec::line-18a::b01: "the smaller of the loss on Form
 * 4797, line 11, or the loss on Form 4684, line 35, column (b)(ii)", only with
 * a gain on line 3 and a loss on line 11). The first case is anaiya's.
 */

import { describe, expect, it } from "vitest";
import { form4797Lines, type Form4797Inputs } from "../../../../src/federal/4797/lines.js";
import { placeProperty } from "../../../../src/federal/4797/properties.js";

const lot = placeProperty(
  {
    description: "Parking lot",
    kind: "land",
    dateAcquired: "2015-03-01",
    dateSold: "2025-08-20",
    grossSalesPrice: 40000,
    costOrOtherBasis: 60000,
  },
  40000,
);

const inputs = (casualty: Form4797Inputs["casualty"], properties = [lot]): Form4797Inputs => ({
  properties,
  reportedProceeds: [],
  recaptures: [],
  casualty,
});

describe("anaiya: a lot sold at a loss and Form 4684's line 39 gain", () => {
  const lines = form4797Lines(
    inputs({ line3: 9250, line14: -6000, line35IncomeProducing: 56750, waits: false }),
  );

  it("adds line 3 to line 7 and line 14 to line 17", () => {
    expect(lines).toMatchObject({
      line3: 9250,
      line7: -10750,
      line11: 10750,
      line14: -6000,
      line17: -16750,
    });
  });

  it("takes the smaller loss on line 18a and redetermines line 18b without it", () => {
    expect(lines).toMatchObject({ line18a: 10750, line18b: -6000 });
  });
});

describe("limits", () => {
  it("takes line 35 (b)(ii) on 18a when it is the smaller loss", () => {
    const lines = form4797Lines(inputs({ line3: 9250, line35IncomeProducing: 4000, waits: false }));
    expect(lines).toMatchObject({ line11: 10750, line18a: 4000, line18b: -6750 });
  });

  it("has no line 18a with a gain on line 7", () => {
    const lines = form4797Lines(
      inputs({ line3: 9250, line35IncomeProducing: 4000, waits: false }, []),
    );
    expect(lines.line7).toBe(9250);
    expect(lines.line11).toBeUndefined();
    expect(lines.line18a).toBeUndefined();
  });

  it("is unchanged with no Form 4684 amounts", () => {
    const before = form4797Lines(inputs(undefined));
    expect(before).toMatchObject({
      line3: undefined,
      line14: undefined,
      line18a: undefined,
      line17: -20000,
      line18b: -20000,
    });
  });

  it("waits on lines 7–18b while Form 4684's Part II waits", () => {
    const lines = form4797Lines(inputs({ waits: true }));
    expect(lines.waitsForLine8).toBe(true);
    for (const line of [lines.line3, lines.line7, lines.line14, lines.line17, lines.line18b]) {
      expect(line).toBeUndefined();
    }
  });
});
