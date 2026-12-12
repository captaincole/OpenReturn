/*
 * California's Worksheet 2 for Schedule CA (540) line 12 column B
 * (schedule-ca-F44, 3503-F1): the FTB 3503 property off its line, cash at
 * 50%, conservation contributions at 30%.
 */

import { describe, expect, it } from "vitest";
import {
  pub526Worksheet2,
  type GiftsByLimit,
} from "../../../../../src/federal/schedule-a/giftLimits.js";
import {
  californiaAllowedGifts,
  californiaGifts,
} from "../../../../../src/state/ca/schedule-ca/californiaGiftLimits.js";

const NONE: GiftsByLimit = {
  conservation: 0,
  capitalGainOther: 0,
  cashOther: 0,
  noncashOther: 0,
  capitalGainFifty: 0,
  noncashFifty: 0,
  cashFifty: 0,
};

describe("California's gift limits", () => {
  it("the finding's example: $100,000 AGI, $5,000 FTB 3503 land, a $40,000 easement: column B $15,000", () => {
    const gifts = { ...NONE, capitalGainFifty: 5_000, conservation: 40_000 };
    const property = [{ line: "capitalGainFifty" as const, amount: 5_000 }];
    // Federal: $5,000 at 30%, then the easement up to 50% less $5,000: $45,000 in all.
    expect(pub526Worksheet2(gifts, 100_000).noncash).toBe(45_000);
    // California: the land out, the easement on line 8 at 30%: $30,000.
    expect(californiaAllowedGifts(gifts, property, 100_000).noncash).toBe(30_000);
  });

  it("moves the easement to line 8 and takes the property off its own line", () => {
    const gifts = { ...NONE, capitalGainFifty: 65_000, conservation: 10_000 };
    const property = [{ line: "capitalGainFifty" as const, amount: 45_000 }];
    expect(californiaGifts(gifts, property)).toEqual({
      ...NONE,
      capitalGainFifty: 30_000,
      conservation: 0,
    });
  });

  it("limits cash to 50% of AGI, not 60%", () => {
    const gifts = { ...NONE, cashFifty: 58_000 };
    expect(pub526Worksheet2(gifts, 100_000).cash).toBe(58_000);
    expect(californiaAllowedGifts(gifts, [], 100_000).cash).toBe(50_000);
  });
});
