/*
 * Pub. 526 Worksheet 2 (irs-pub-526-2025::sec::worksheet-2-applying-the-deduction-limits::b01–b11)
 * with the publication's own examples (::how-to-figure-your-deduction-when::b03–b04,
 * ::limits-based-on-30-of-agi::b01–b02) and law audit finding schedule-a-F7.
 */

import { describe, expect, it } from "vitest";
import {
  pub526Worksheet2,
  underEveryLimit,
  type GiftsByLimit,
} from "../../../../src/federal/schedule-a/giftLimits.js";

const NONE: GiftsByLimit = {
  conservation: 0,
  capitalGainOther: 0,
  cashOther: 0,
  noncashOther: 0,
  capitalGainFifty: 0,
  noncashFifty: 0,
  cashFifty: 0,
};

const gifts = (some: Partial<GiftsByLimit>): GiftsByLimit => ({ ...NONE, ...some });

describe("pub526Worksheet2", () => {
  it("limits appreciated stock given to a public charity to 30% of AGI (schedule-a-F7)", () => {
    const allowed = pub526Worksheet2(gifts({ capitalGainFifty: 200000 }), 400000);
    expect(allowed).toEqual({ cash: 0, noncash: 120000 });
  });

  it("follows the publication's example of the order of the limits", () => {
    // AGI $50,000: $2,000 cash and land worth $28,000 to a church, $5,000 cash to a private nonoperating foundation.
    const allowed = pub526Worksheet2(
      gifts({ cashFifty: 2000, capitalGainFifty: 28000, cashOther: 5000 }),
      50000,
    );
    expect(allowed).toEqual({ cash: 2000, noncash: 15000 });
  });

  it("follows the example of the two separate 30% limits", () => {
    // AGI $50,000: capital gain property of $15,000 to a 50% limit organization, $10,000 cash to another.
    const allowed = pub526Worksheet2(gifts({ capitalGainFifty: 15000, cashOther: 10000 }), 50000);
    expect(allowed).toEqual({ cash: 10000, noncash: 15000 });
  });

  it("limits cash to 50% limit organizations to 60% of AGI", () => {
    expect(pub526Worksheet2(gifts({ cashFifty: 300000 }), 400000).cash).toBe(240000);
  });

  it("limits other noncash gifts to 50% of AGI less the cash allowed", () => {
    const allowed = pub526Worksheet2(gifts({ cashFifty: 40000, noncashFifty: 30000 }), 100000);
    expect(allowed).toEqual({ cash: 40000, noncash: 10000 });
  });

  it("limits capital gain property to other organizations to 20% of AGI", () => {
    expect(pub526Worksheet2(gifts({ capitalGainOther: 50000 }), 100000).noncash).toBe(20000);
  });

  it("allows a conservation contribution up to 50% of AGI less the other gifts allowed", () => {
    const allowed = pub526Worksheet2(gifts({ cashFifty: 20000, conservation: 60000 }), 100000);
    expect(allowed).toEqual({ cash: 20000, noncash: 30000 });
  });

  it("floors negative or zero AGI at $0 so deductions never turn negative (Pub. 526 Worksheet 2)", () => {
    expect(pub526Worksheet2(gifts({ cashFifty: 17679 }), -3000)).toEqual({ cash: 0, noncash: 0 });
    expect(
      pub526Worksheet2(
        gifts({
          cashFifty: 5000,
          cashOther: 2000,
          capitalGainFifty: 4000,
          capitalGainOther: 3000,
          conservation: 1000,
        }),
        -10000,
      ),
    ).toEqual({ cash: 0, noncash: 0 });
    expect(pub526Worksheet2(gifts({ cashFifty: 5000 }), 0)).toEqual({ cash: 0, noncash: 0 });
  });
});

describe("underEveryLimit", () => {
  it("is true at 20% of AGI and false above it", () => {
    expect(underEveryLimit(80000, 400000)).toBe(true);
    expect(underEveryLimit(80001, 400000)).toBe(false);
  });

  it("floors negative AGI at $0 so zero gifts are under limit and positive gifts are not", () => {
    expect(underEveryLimit(0, -3000)).toBe(true);
    expect(underEveryLimit(1, -3000)).toBe(false);
  });
});
