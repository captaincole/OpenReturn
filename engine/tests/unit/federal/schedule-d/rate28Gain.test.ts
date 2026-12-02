/*
 * The 28% Rate Gain Worksheet (irs-1040sd-inst-2025::sec::line-18::b02, b03).
 * The instructions print no example with numbers; these are limit tests of
 * the worksheet's own arithmetic.
 */

import { describe, expect, it } from "vitest";
import {
  linesOneThroughFour,
  rate28GainWorksheet,
  type Rate28GainInputs,
} from "../../../../src/federal/schedule-d/rate28Gain.js";

const NONE: Rate28GainInputs = {
  form8949Collectibles: 0,
  section1202Exclusion: 0,
  otherFormsCollectibles: 0,
  reportedCollectibles: 0,
  longTermLossCarryover: 0,
  scheduleDLine7Loss: 0,
};

describe("28% Rate Gain Worksheet", () => {
  it("combines lines 1 through 6 (the arinvar return)", () => {
    const lines = rate28GainWorksheet({
      ...NONE,
      form8949Collectibles: 20000,
      reportedCollectibles: 400,
      longTermLossCarryover: 500,
      scheduleDLine7Loss: 2050,
    });
    expect(lines).toEqual({
      line1: 20000,
      line2: 0,
      line3: 0,
      line4: 400,
      line5: -500,
      line6: -2050,
      line7: 17850,
    });
    expect(linesOneThroughFour(lines)).toBe(20400);
  });

  it("enters -0- on line 7 when the losses are larger", () => {
    const lines = rate28GainWorksheet({
      ...NONE,
      form8949Collectibles: 1000,
      scheduleDLine7Loss: 4000,
    });
    expect(lines.line7).toBe(0);
  });

  it("keeps a collectibles loss on line 1 and in the total of lines 1 through 4", () => {
    const lines = rate28GainWorksheet({
      ...NONE,
      form8949Collectibles: -1500,
      reportedCollectibles: 1000,
    });
    expect(lines.line7).toBe(0);
    expect(linesOneThroughFour(lines)).toBe(-500);
  });

  it("rounds line 2 once, after adding the entries (specific-instructions::b01)", () => {
    const lines = rate28GainWorksheet({ ...NONE, section1202Exclusion: 3333.33 + 3333.33 });
    expect(lines.line2).toBe(6667);
  });

  it("adds the other forms' collectibles on line 3", () => {
    expect(rate28GainWorksheet({ ...NONE, otherFormsCollectibles: 2500 }).line7).toBe(2500);
  });
});
