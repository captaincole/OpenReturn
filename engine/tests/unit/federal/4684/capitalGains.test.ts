/*
 * Source: irs-4684-inst-2025::sec::line-15::b01 (a net gain: the short-term
 * net on Schedule D line 4, the long-term net on line 11) and
 * irs-1040sd-inst-2025::sec::line-18::b02 (a collectible's gain). The first case is
 * anaiya's Section A (her README's hand check); the others are limit tests.
 */

import { describe, expect, it } from "vitest";
import type { CasualtyEventFactValue, CasualtyPropertyValue } from "../../../../src/facts/index.js";
import {
  MIXED_PERIOD_GAP,
  casualtyCapitalGains,
  needsHoldingPeriod,
} from "../../../../src/federal/4684/capitalGains.js";

const loss = (overrides: Partial<CasualtyPropertyValue>): CasualtyPropertyValue => ({
  type: "Item",
  costBasis: 18000,
  reimbursement: 9000,
  fairMarketValueBefore: 16000,
  fairMarketValueAfter: 4000,
  heldMoreThanOneYear: true,
  ...overrides,
});

const gain = (basis: number, received: number, long: boolean): CasualtyPropertyValue => ({
  type: "Item",
  costBasis: basis,
  reimbursement: received,
  reimbursementReceived: received,
  gainNotRecognized: 0,
  gainNotRecognized: 0,
  fairMarketValueBefore: received,
  fairMarketValueAfter: 0,
  heldMoreThanOneYear: long,
  collectible: false,
});

const event = (properties: CasualtyPropertyValue[], declared = true): CasualtyEventFactValue => ({
  description: "Event",
  federallyDeclaredDisaster: declared,
  qualifiedDisasterLoss: false,
  properties,
});

const burglary = event([gain(4000, 9000, true), gain(2500, 3100, false)], false);
const hurricane = event([loss({})]);
const tornado = event([
  loss({
    costBasis: 3000,
    reimbursement: 0,
    fairMarketValueBefore: 2800,
    fairMarketValueAfter: 1000,
  }),
]);

describe("anaiya: line 15 is a $1,000 net gain", () => {
  it("sends $600 short-term to line 4 and $400 long-term to line 11", () => {
    expect(casualtyCapitalGains([burglary, hurricane, tornado])).toEqual({
      shortTerm: 600,
      longTerm: 400,
      gap: undefined,
      waits: false,
    });
  });
});

describe("limits", () => {
  it("sends nothing when line 13 is not more than line 14", () => {
    expect(casualtyCapitalGains([event([gain(1000, 1100, true)]), hurricane])).toMatchObject({
      shortTerm: undefined,
      longTerm: undefined,
    });
    expect(casualtyCapitalGains([])).toMatchObject({ shortTerm: undefined, waits: false });
  });

  it("waits for a holding period a net gain needs, and asks for it", () => {
    const unknown = event([{ ...gain(1000, 5000, true), heldMoreThanOneYear: undefined }], false);
    expect(casualtyCapitalGains([unknown])).toMatchObject({ waits: true });
    expect(needsHoldingPeriod([unknown])).toEqual([true]);
    expect(needsHoldingPeriod([hurricane])).toEqual([false]);
  });

  it("does not split one event's $100 reduction between periods", () => {
    const mixed = event([
      loss({
        costBasis: 2000,
        reimbursement: 0,
        fairMarketValueBefore: 2000,
        fairMarketValueAfter: 0,
      }),
      loss({
        costBasis: 2000,
        reimbursement: 0,
        fairMarketValueBefore: 2000,
        fairMarketValueAfter: 0,
        heldMoreThanOneYear: false,
      }),
    ]);
    expect(casualtyCapitalGains([event([gain(1000, 20000, true)], false), mixed]).gap).toBe(
      MIXED_PERIOD_GAP,
    );
  });

  /*
   * The reviewer's case: jewelry (basis $4,000, insurance $9,000, long-term) in
   * place of the handbag. Worksheet line 3 takes its $5,000 line 4 gain
   * (irs-1040sd-inst-2025::sec::line-18::b02); the parts do not change.
   */
  it("names a collectible's line 4 gain for the 28% worksheet, and asks the answer", () => {
    const jewelry = { ...gain(4000, 9000, true), collectible: true };
    const stolen = event([jewelry, gain(2500, 3100, false)], false);
    expect(casualtyCapitalGains([stolen, hurricane, tornado])).toEqual({
      shortTerm: 600,
      longTerm: 400,
      collectibles: 5000,
      gap: undefined,
      waits: false,
    });
    const unanswered = event([{ ...jewelry, collectible: undefined }], false);
    expect(casualtyCapitalGains([unanswered, hurricane])).toMatchObject({ waits: true });
    expect(needsHoldingPeriod([unanswered, hurricane])).toEqual([true, false]);
  });

  it("does not ask a short-term gain, or a gain in a net-loss year, whether it is a collectible", () => {
    const shortTerm = { ...gain(2500, 3100, false), collectible: undefined };
    expect(casualtyCapitalGains([event([shortTerm], false)])).toMatchObject({ shortTerm: 600 });
    const longTerm = { ...gain(1000, 1100, true), collectible: undefined };
    expect(needsHoldingPeriod([event([longTerm], false), hurricane])).toEqual([false, false]);
  });

  it("keeps a net short-term loss when the long-term gain is larger", () => {
    const shortLoss = event([loss({ heldMoreThanOneYear: false })]);
    expect(
      casualtyCapitalGains([event([gain(1000, 10000, true)], false), shortLoss]),
    ).toMatchObject({
      shortTerm: -2900,
      longTerm: 9000,
    });
  });
});
