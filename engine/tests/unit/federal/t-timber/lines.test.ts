/*
 * Form T (Timber) arithmetic, from the published examples and from limits
 * that need no source. Pub. 225 and Pub. 544 hold the only numeric examples
 * (.scratch evidence, and the comments of t-timber/lines.ts).
 */

import { describe, expect, it } from "vitest";
import type {
  TimberAcquisitionFactValue,
  TimberSaleFactValue,
} from "../../../../src/facts/index.js";
import {
  acquisitionLines,
  type AcquisitionLines,
} from "../../../../src/federal/t-timber/acquisitions.js";
import {
  decimalText,
  quantityText,
  unitRateText,
} from "../../../../src/federal/t-timber/format.js";
import { LAND_BELOW_ZERO, landLines } from "../../../../src/federal/t-timber/land.js";
import {
  DEPLETION_NO_QUANTITY,
  DEPLETION_TOO_MUCH,
  depletionLines,
  line14,
  section194bLimit,
  standSplit,
  type DepletionLines,
} from "../../../../src/federal/t-timber/lines.js";
import { reforestationLines } from "../../../../src/federal/t-timber/reforestation.js";
import { saleLines, type SaleLines } from "../../../../src/federal/t-timber/sales.js";
import { roundDollars } from "../../../../src/money.js";

const figured = (inputs: Parameters<typeof depletionLines>[0]): DepletionLines => {
  const lines = depletionLines(inputs);
  if (typeof lines === "string") throw new Error(lines);
  return lines;
};

describe("Part II depletion: Pub. 225, Timber Depletion (irs-pub-225-2025::sec::timber-depletion::b03)", () => {
  // "the standing timber could produce 300,000 units ... the adjusted basis ... was $24,000. You then cut and sold 27,000 units."
  const lines = figured({ priorQuantity: 300000, priorBasis: 24000, cut: 27000 });

  it("the depletion unit is $0.08 ($24,000 ÷ 300,000)", () => {
    expect(lines.line8).toBeCloseTo(0.08, 10);
    expect(unitRateText(lines.line8!)).toBe("0.0800");
  });

  it("the depletion for the 27,000 units cut is $2,160 (27,000 × $0.08)", () => {
    expect(lines.line10).toBe(2160);
  });

  it("selling only 20,000 of them keeps the unit at $0.08: $1,600 deducted, $560 in closing inventory", () => {
    expect(roundDollars(20000 * lines.line8!)).toBe(1600);
    expect(roundDollars(7000 * lines.line8!)).toBe(560);
    // Line 10 is the depletion for the timber cut, sold or not.
    expect(lines.line10).toBe(1600 + 560);
  });

  it("line 16 keeps what is left: 273,000 units and $21,840", () => {
    expect(lines.line16a).toBe(273000);
    expect(lines.line16b).toBe(21840);
  });
});

describe("Part II with a section 631(a) election: Pub. 544, Timber (irs-pub-544-2025::sec::subdivision-of-land::b05)", () => {
  // "4,000 MBF ... It had an adjusted basis for depletion of $40 per MBF ... FMV of $350 per MBF. It was cut in April."
  const lines = figured({ priorQuantity: 4000, priorBasis: 160000, cut: 4000 });

  it("the unit rate is $40 per MBF and the basis of the timber cut is $160,000", () => {
    expect(unitRateText(lines.line8!)).toBe("40.0000");
    expect(lines.line10).toBe(160000);
  });

  it("the section 1231 gain on Form 4797 is $1,240,000 (FMV $1,400,000 less $160,000)", () => {
    expect(4000 * 350 - lines.line10).toBe(1240000);
  });

  it("cutting the whole account leaves 0 on line 16", () => {
    expect(lines.line16a).toBe(0);
    expect(lines.line16b).toBe(0);
  });
});

describe("Part II limits", () => {
  it("line 7 adds lines 2 through 6, and a correction can be negative", () => {
    const lines = figured({
      priorQuantity: 1000,
      priorBasis: 50000,
      correction: -100,
      growthQuantity: 50,
      premerchantableQuantity: 20,
      premerchantableBasis: 400,
      deferredQuantity: 10,
      deferredBasis: 600,
      acquiredQuantity: 220,
      acquiredBasis: 11000,
      additionToCapital: 1000,
    });
    expect(lines.line7a).toBe(1200);
    expect(lines.line7b).toBe(63000);
    expect(lines.line8).toBe(52.5);
  });

  it("line 15 adds lines 9, 11 and 13 and lines 10, 12 and 14; line 16 is line 7 less line 15", () => {
    const lines = figured({
      priorQuantity: 1000,
      priorBasis: 100000,
      cut: 100,
      disposed: 200,
      lost: 50,
      fmvDecrease: 5000,
    });
    expect(lines.line15a).toBe(350);
    expect([lines.line10, lines.line12, lines.line14]).toEqual([10000, 20000, 5000]);
    expect(lines.line15b).toBe(35000);
    expect(lines.line16a).toBe(650);
    expect(lines.line16b).toBe(65000);
  });

  it("a rate that does not divide evenly still empties the account when all of it is cut", () => {
    const lines = figured({ priorQuantity: 3, priorBasis: 100000, cut: 1, disposed: 2 });
    expect(lines.line10 + lines.line12).toBe(100000);
    expect(lines.line16b).toBe(0);
  });

  it("removing more timber than line 7 holds is a gap", () => {
    expect(depletionLines({ priorQuantity: 100, priorBasis: 1000, cut: 101 })).toBe(
      DEPLETION_TOO_MUCH,
    );
  });

  it("removing timber from an account with no quantity is a gap", () => {
    expect(depletionLines({ priorQuantity: 0, priorBasis: 1000, cut: 5 })).toBe(
      DEPLETION_NO_QUANTITY,
    );
  });

  it("losing timber without a stated FMV decrease leaves lines 14, 15b and 16b waiting", () => {
    const lines = figured({ priorQuantity: 1000, priorBasis: 100000, cut: 100, lost: 50 });
    expect([lines.line10, lines.line15a, lines.line16a]).toEqual([10000, 150, 850]);
    expect([lines.line14, lines.line15b, lines.line16b]).toEqual([undefined, undefined, undefined]);
  });

  it("an account with nothing removed has no line 8 when it has no quantity, and 0 removed", () => {
    const lines = figured({ priorQuantity: 0, priorBasis: 0 });
    expect(lines.line8).toBeUndefined();
    expect(lines.line15b).toBe(0);
  });
});

describe("Part II line 14 (irs-t-timber-inst-2025::sec::lines-1-through-6::b01)", () => {
  it("is the decrease in FMV when it is less than the basis of the timber lost (t-timber-4)", () => {
    expect(line14(3000, 100000)).toBe(3000);
  });

  it("is 0 when no decrease in FMV is stated", () => {
    expect(line14(undefined, 100000)).toBe(0);
  });

  it("a smaller decrease leaves the rest of the basis in the account (t-timber-4)", () => {
    const lines = figured({ priorQuantity: 1000, priorBasis: 100000, lost: 50, fmvDecrease: 3000 });
    expect([lines.line14, lines.line15b, lines.line16b]).toEqual([3000, 3000, 97000]);
  });

  it("is the decrease in FMV when it is more than the basis of the timber lost", () => {
    expect(line14(6500, 100000)).toBe(6500);
  });

  it("is never more than the block's basis left", () => {
    expect(line14(90000, 20000)).toBe(20000);
    expect(line14(undefined, -5)).toBe(0);
  });
});

describe("Part IV split (irs-t-timber-inst-2025::sec::line-4a::b01)", () => {
  const stand = (reforestation: number, elects194b = true, elects194a = true) => ({
    reforestation,
    elects194b,
    elects194a,
  });

  it("the limit is $10,000 for each property, $5,000 married filing separately", () => {
    expect(section194bLimit(false)).toBe(10000);
    expect(section194bLimit(true)).toBe(5000);
  });

  it("costs under the limit are all deducted", () => {
    expect(standSplit(stand(8100), 10000)).toEqual({ expensed: 8100, amortized: 0 });
  });

  it("costs at the limit are all deducted, and $1 over is amortized", () => {
    expect(standSplit(stand(10000), 10000)).toEqual({ expensed: 10000, amortized: 0 });
    expect(standSplit(stand(10001), 10000)).toEqual({ expensed: 10000, amortized: 1 });
  });

  it("the rest is amortized under section 194(a), so line 4a + line 4b is line 3", () => {
    expect(standSplit(stand(14000), 10000)).toEqual({ expensed: 10000, amortized: 4000 });
    expect(standSplit(stand(14000), 5000)).toEqual({ expensed: 5000, amortized: 9000 });
  });

  it("a property that elects only to amortize deducts nothing", () => {
    expect(standSplit(stand(14000, false, true), 10000)).toEqual({ expensed: 0, amortized: 14000 });
  });

  it("a property that elects neither capitalizes, on neither line", () => {
    expect(standSplit(stand(14000, false, false), 10000)).toEqual({ expensed: 0, amortized: 0 });
    expect(standSplit(stand(14000, true, false), 10000)).toEqual({ expensed: 10000, amortized: 0 });
  });

  it("unknown filing status still computes lines 4a and 4b for 194(a)-only and capitalized-only stands", () => {
    const amortOnly = {
      standId: "QTP-A",
      heldFor: "investment" as const,
      activities: [{ kind: "Planting", acres: 20, expenditures: 15000, reforestation: true }],
      elects194bDeduction: false,
      elects194aAmortization: true,
    };
    expect(reforestationLines([amortOnly], undefined)).toMatchObject({
      line4a: 0,
      line4b: 15000,
    });
    const capOnly = { ...amortOnly, elects194aAmortization: false };
    expect(reforestationLines([capOnly], undefined)).toMatchObject({
      line4a: 0,
      line4b: 0,
    });
  });
});

const purchase: TimberAcquisitionFactValue = {
  account: "North block",
  location: "Sec. 2",
  seller: "A seller",
  dateAcquired: "2025-02-01",
  method: "purchase",
  paid: { cash: 20000, interestBearingNotes: 5000 },
  legalExpenses: 600.4,
  acquisitionExpenses: 399.6,
  allocation: {
    forestedLand: { acres: 20, basis: 12000 },
    merchantableTimber: [{ unit: "Cord", quantity: 280, basis: 14000 }],
  },
};

const acquired = (value: TimberAcquisitionFactValue): AcquisitionLines => {
  const lines = acquisitionLines(value);
  if (typeof lines === "string") throw new Error(lines);
  return lines;
};

describe("Part I (irs-t-timber-inst-2025::sec::how-to-report-acquisitions::b01)", () => {
  it("line 8 adds lines 4a through 7, and line 9h adds the allocation", () => {
    const lines = acquired(purchase);
    expect([lines.line4a, lines.line4b, lines.line6, lines.line7]).toEqual([20000, 5000, 600, 400]);
    expect(lines.line8).toBe(26000);
    expect(lines.rows?.total).toBe(26000);
    expect(lines.rows?.merchantable[0]?.perUnit).toBe(50);
  });

  it("an allocation that does not add to line 8 is a gap", () => {
    const off = { ...purchase, legalExpenses: 700 };
    expect(acquisitionLines(off)).toMatch(/does not add to line 8/);
  });

  it("an acquisition of $10,000 or more needs lines 2 and 3; a smaller one may leave them out", () => {
    expect(acquisitionLines({ ...purchase, location: undefined })).toMatch(/\$10,000 or more/);
    const small: TimberAcquisitionFactValue = {
      account: "North block",
      method: "purchase",
      paid: { cash: 9999 },
      allocation: { forestedLand: { acres: 10, basis: 9999 } },
    };
    expect(acquired(small).line8).toBe(9999);
  });

  it("a gift skips lines 4 through 7 and states its basis on line 8", () => {
    const gift: TimberAcquisitionFactValue = {
      account: "North block",
      location: "Sec. 3",
      seller: "A parent",
      dateAcquired: "2025-05-01",
      method: "gift",
      giftOrInheritanceBasis: 30000,
      allocation: { forestedLand: { acres: 30, basis: 30000 } },
    };
    const lines = acquired(gift);
    expect(lines.line4a).toBeUndefined();
    expect(lines.line8).toBe(30000);
  });

  it("a pay-as-cut right leaves lines 4 through 9 blank and lists its provisions", () => {
    const right: TimberAcquisitionFactValue = {
      account: "Cutting contract 7",
      method: "purchase",
      payAsCutProvisions: ["5 years; 400 MBF a year minimum", "$210 per MBF fir, $120 hemlock"],
    };
    const lines = acquired(right);
    expect(lines.line8).toBeUndefined();
    expect(lines.rows).toBeUndefined();
    expect(lines.explanation).toEqual(right.payAsCutProvisions);
  });
});

const sale: TimberSaleFactValue = {
  account: "North block",
  location: "Sec. 2",
  purchaser: "A mill",
  dateOfSale: "2025-09-01",
  received: { cash: 30000 },
  otherConsideration: 2000,
  basis: { merchantableTimber: [{ unit: "MBF", quantity: 100, timberAccount: "north" }] },
  directSaleExpenses: 1500,
  section631bOutrightSale: true,
  occasionalSale: false,
};

const sold = (value: TimberSaleFactValue, rate: number): SaleLines => {
  const lines = saleLines(value, () => rate);
  if (typeof lines === "string") throw new Error(lines);
  return lines;
};

describe("Part III (irs-t-timber-inst-2025::sec::part-iii::b01, b02)", () => {
  it("line 8 is line 6 less lines 7h and 7i; a row from an account takes its unit rate", () => {
    const lines = sold(sale, 115);
    expect(lines.line6).toBe(32000);
    expect(lines.rows.total).toBe(11500);
    expect(lines.line8).toBe(32000 - 11500 - 1500);
  });

  it("a loss is negative", () => {
    expect(sold(sale, 400).line8).toBe(32000 - 40000 - 1500);
  });

  it("a pay-as-cut sale leaves lines 5a, 5b and 6 for its provisions and takes line 8 from line 4", () => {
    const payAsCut = {
      ...sale,
      otherConsideration: undefined,
      payAsCutProvisions: ["3 years; $250 per MBF as cut"],
    };
    const lines = sold(payAsCut, 115);
    expect(lines.line5a).toBeUndefined();
    expect(lines.line6).toBeUndefined();
    expect(lines.explanation).toEqual(payAsCut.payAsCutProvisions);
    expect(lines.line8).toBe(30000 - 11500 - 1500);
  });

  it("a sale of $10,000 or more needs lines 2 and 3", () => {
    expect(saleLines({ ...sale, purchaser: undefined }, () => 115)).toMatch(/\$10,000 or more/);
  });

  it("a row whose account has no rate takes its gap", () => {
    expect(saleLines(sale, () => ({ gap: "no rate" }))).toBe("no rate");
  });
});

describe("Part V (irs-t-timber-face-2025::sec::face-part-v::b01)", () => {
  const account = {
    name: "Farm",
    beginning: { acres: 320, basis: 256000 },
    otherChanges: { acres: -2, basis: -1600 },
  };

  it("line 6 adds lines 2 and 3, subtracts line 4 and adds line 5", () => {
    const lines = landLines(account, { acres: 80, basis: 100000 }, { acres: 10, basis: 9000 });
    if (typeof lines === "string") throw new Error(lines);
    expect(lines.line6).toEqual({ acres: 388, basis: 345400, ratePerAcre: 890.21 });
  });

  it("a balance below zero is a gap", () => {
    expect(landLines(account, undefined, { acres: 400, basis: 1 })).toBe(LAND_BELOW_ZERO);
  });
});

describe("printing", () => {
  it("prints decimals with separators and quantities whole when whole", () => {
    expect(decimalText(1234.5, 2)).toBe("1,234.50");
    expect(decimalText(-0.125, 2)).toBe("-0.13");
    expect(quantityText(300000)).toBe("300,000");
    expect(quantityText(12.5)).toBe("12.50");
    expect(quantityText(-60)).toBe("-60");
    expect(unitRateText(394000 / 3370)).toBe("116.9139");
  });
});
