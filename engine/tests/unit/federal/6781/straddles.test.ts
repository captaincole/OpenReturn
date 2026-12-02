/*
 * Form 6781 Part II and Part III from published examples (Pub. 550 for 2025,
 * the 1.1092(b)-3T regulations) and limit tests.
 */

import { describe, expect, it } from "vitest";
import type {
  StraddlePositionFactValue,
  YearEndPositionFactValue,
} from "../../../../src/facts/index.js";
import { partI } from "../../../../src/federal/6781/lines.js";
import { partII, partIII } from "../../../../src/federal/6781/straddles.js";

const position = (slug: string, value: Partial<StraddlePositionFactValue>) => ({
  key: `capital_gains.straddle_position.${slug}`,
  value: {
    description: `${slug} position`,
    dateEntered: "03/03/2025",
    dateClosed: "11/14/2025",
    character: "short_term",
    ...value,
  } as StraddlePositionFactValue,
});

/* A closed position with a loss of `loss` and the unrecognized gain on what offsets it. */
const lossPosition = (slug: string, loss: number, gain: number, extra = {}) =>
  position(slug, {
    grossSalesPrice: 20000,
    costOrBasis: 20000 + loss,
    unrecognizedGainOnOffsettingPositions: gain,
    ...extra,
  });

describe("Form 6781 Part II, published examples", () => {
  /*
   * irs-pub-550-2025::sec::loss-deferral-rules::b01: a $15,000 loss on a closed
   * position, $12,750 of unrecognized gain on the open offsetting position. The
   * deductible loss is $2,250; $12,750 carries forward.
   */
  it("Pub. 550 loss deferral example: 15,000 − 12,750 = 2,250", () => {
    const result = partII([lossPosition("closed", 15000, 12750)]);
    const row = result.lossRows[0]!;
    expect(row).toMatchObject({ loss: 15000, unrecognizedGain: 12750, recognizedLoss: 2250 });
    expect(result.line11a).toBe(2250);
    expect(row.loss - row.recognizedLoss).toBe(12750);
  });

  /* irs-pub-550-2025::sec::coordination-of-loss-deferral-rules-and::b03, b04, Examples 1 to 3. */
  it("Pub. 550 successor position Example 1: a $10 loss, $10 of gain → none allowed", () => {
    expect(partII([lossPosition("long", 10, 10)]).lossRows[0]!.recognizedLoss).toBe(0);
  });

  it("Pub. 550 Example 2: gains of $4 and $6 offset the whole $10 loss", () => {
    expect(partII([lossPosition("long", 10, 4 + 6)]).lossRows[0]!.recognizedLoss).toBe(0);
  });

  it("Pub. 550 Example 3: $8 of gain (an $8 loss does not net) → $2 allowed", () => {
    expect(partII([lossPosition("long", 10, 8)]).lossRows[0]!.recognizedLoss).toBe(2);
  });

  /*
   * irs-pub-550-2025::sec::mixed-straddle-elections::b05, b06 (Election B) and
   * 26 CFR 1.1092(b)-3T(b)(6) Example 4: a net amount due to the section 1256
   * contract is 60/40 and goes in Part I.
   */
  it("Pub. 550 Election B Example 1: a $200 net gain → 80 short, 120 long", () => {
    expect(partI([800 - 600])).toMatchObject({ line7: 200, line8: 80, line9: 120 });
  });

  it("Pub. 550 Election B Example 2: a $25 net loss → (10) and (15)", () => {
    expect(partI([475 - 500])).toMatchObject({ line7: -25, line8: -10, line9: -15 });
  });

  it("Regulations 1.1092(b)-3T(b)(6) Example 4: a $400 net loss → (160) and (240)", () => {
    expect(partI([-400])).toMatchObject({ line8: -160, line9: -240 });
  });
});

describe("Form 6781 Part II, routing", () => {
  it("short and long term rows go to lines 11a, 11b, 13a and 13b", () => {
    const result = partII([
      lossPosition("a", 3000, 1000),
      lossPosition("b", 5000, 0, { character: "long_term" }),
      position("c", { grossSalesPrice: 9000, costOrBasis: 7500 }),
      position("d", { grossSalesPrice: 4000, costOrBasis: 1000, character: "long_term" }),
    ]);
    expect([result.line11a, result.line11b, result.line13a, result.line13b]).toEqual([
      2000, 5000, 1500, 3000,
    ]);
    expect(result.line4Part).toBeUndefined();
  });

  it("a section 1256 part adds back its deferred loss on line 4 and stays off line 11", () => {
    const result = partII([lossPosition("futures", 9000, 5500, { character: "section_1256" })]);
    expect(result.lossRows[0]!.recognizedLoss).toBe(3500);
    expect(result.line4Part).toBe(5500);
    expect(result.line11a).toBeUndefined();
    // Line 1 holds the 1099-B's (9,000); with line 4, line 5 is the recognized (3,500).
    expect(partI([-9000], result.line4Part).line5).toBe(-3500);
  });

  it("a deferred loss is never more than the loss (unrecognized gain above the loss)", () => {
    const result = partII([lossPosition("futures", 900, 5500, { character: "section_1256" })]);
    expect(result.line4Part).toBe(900);
  });

  it("a 60/40 loss enters Part I as a negative line 4 amount (6781-2)", () => {
    const result = partII([lossPosition("forward", 15000, 12750, { character: "sixty_forty" })]);
    expect(result.line4Part).toBe(-2250);
    expect(partI([], result.line4Part)).toMatchObject({ line7: -2250, line8: -900, line9: -1350 });
  });

  it("a gain row of a section 1256 part prints on line 12 and stays off line 13", () => {
    const result = partII([
      position("futures", { grossSalesPrice: 5000, costOrBasis: 2000, character: "section_1256" }),
    ]);
    expect(result.gainRows[0]!.gain).toBe(3000);
    expect([result.line13a, result.line13b]).toEqual([undefined, undefined]);
  });

  it("a loss carried from 2024 is column (f) of its own row, reduced by column (g)", () => {
    const result = partII([
      position("carried", {
        dateEntered: undefined,
        dateClosed: undefined,
        priorYearDisallowedLoss: 12750,
        unrecognizedGainOnOffsettingPositions: 4000,
        character: "sixty_forty",
      }),
    ]);
    expect(result.lossRows[0]).toMatchObject({ loss: 12750, recognizedLoss: 8750 });
    expect(result.incompleteKeys).toEqual([]);
  });

  it("each column rounds to whole dollars before the subtraction", () => {
    const result = partII([
      position("cents", {
        grossSalesPrice: 1000.49,
        costOrBasis: 1500.5,
        unrecognizedGainOnOffsettingPositions: 100.5,
      }),
    ]);
    expect(result.lossRows[0]).toMatchObject({
      loss: 501,
      unrecognizedGain: 101,
      recognizedLoss: 400,
    });
  });

  it("a loss row with no column (g), or a row with no price, waits", () => {
    const result = partII([
      position("no-g", { grossSalesPrice: 100, costOrBasis: 300 }),
      position("no-price", { costOrBasis: 300 }),
    ]);
    expect(result.incompleteKeys).toEqual([
      "capital_gains.straddle_position.no-g",
      "capital_gains.straddle_position.no-price",
    ]);
  });

  it("the gaps: a carried section 1256 loss, a 60/40 gain; a long-term collectible's net amount", () => {
    const result = partII([
      lossPosition("a", 100, 0, { character: "section_1256", priorYearDisallowedLoss: 50 }),
      position("b", { grossSalesPrice: 900, costOrBasis: 100, character: "sixty_forty" }),
      lossPosition("c", 100, 0, { character: "long_term", collectible: true }),
      position("d", {
        grossSalesPrice: 900,
        costOrBasis: 100,
        character: "long_term",
        collectible: true,
      }),
    ]);
    expect(result.carriedSection1256Loss).toBe(true);
    expect(result.sixtyFortyGain).toBe(true);
    // irs-6781-form-2025::sec::line-13b::b02: the gain of $800 less the recognized loss of $100.
    expect(result.collectibles).toBe(700);
  });
});

describe("Form 6781 Part III", () => {
  const held = (slug: string, fairMarketValue: number, adjustedBasis: number) => ({
    key: `capital_gains.straddle_year_end_position.${slug}`,
    value: {
      description: `${slug} shares`,
      dateAcquired: "02/10/2025",
      fairMarketValue,
      adjustedBasis,
    } as YearEndPositionFactValue,
  });

  it("lists each position worth more than its basis, with the difference in column (e)", () => {
    const rows = partIII([held("up", 18250.6, 12000), held("down", 5000, 6000)], true);
    expect(rows).toEqual([
      expect.objectContaining({
        fairMarketValue: 18251,
        adjustedBasis: 12000,
        unrecognizedGain: 6251,
      }),
    ]);
  });

  it("is blank with no recognized loss on any position", () => {
    expect(partIII([held("up", 18000, 12000)], false)).toEqual([]);
  });
});
