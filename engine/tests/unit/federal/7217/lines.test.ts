/*
 * Form 7217's pure rules: Part I (lines.ts) and the section 732(c)
 * allocation of Part II column (e) (allocation.ts). Every numeric example
 * the instructions and Publication 541 print is a test named by its source,
 * then the limits that need no source.
 */

import { describe, expect, it } from "vitest";
import type { PropertyDistributionFactValue } from "../../../../src/facts/index.js";
import { allocateBasis, type AllocationProperty } from "../../../../src/federal/7217/allocation.js";
import {
  basisAfterDistribution,
  form7217Chain,
  form7217PartI,
  type Form7217Input,
} from "../../../../src/federal/7217/lines.js";
import { sum } from "../../../../src/money.js";

const other = (partnershipBasis: number, fairMarketValue: number): AllocationProperty => ({
  kind: "other",
  partnershipBasis,
  fairMarketValue,
});
const inventory = (partnershipBasis: number, fairMarketValue: number): AllocationProperty => ({
  kind: "inventory",
  partnershipBasis,
  fairMarketValue,
});

const bases = (outcome: ReturnType<typeof allocateBasis>) =>
  outcome.kind === "allocated" ? outcome.bases : outcome.reason;

const input = (values: Partial<Form7217Input>): Form7217Input => ({
  liquidating: false,
  partnershipBasisTotal: 0,
  basisBefore: 0,
  money: 0,
  securitiesValue: 0,
  section737Gain: 0,
  ...values,
});

describe("Form 7217 instructions, examples", () => {
  it("Example 1 (irs-7217-inst-2025::sec::calculating-the-amounts-in-column::b02): Jordan's basis in the property is limited to $6,000", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 8000, basisBefore: 10000, money: 4000 }),
    );
    expect(lines).toMatchObject({ line5c: 4000, line6: 4000, line7: 0, line9: 6000, line10: 6000 });
    expect(bases(allocateBasis(lines.line10, [other(8000, 8000)]))).toEqual([6000]);
  });

  it("Example 2 (::b03, ::b04, ::cash-and::b01): Alex's $650 goes $100 inventory, $440 asset X, $110 asset Y", () => {
    const lines = form7217PartI(
      input({ liquidating: true, partnershipBasisTotal: 250, basisBefore: 750, money: 100 }),
    );
    expect(lines).toMatchObject({ line3: 250, line9: 650, line10: 650, line7: 0 });
    const allocated = allocateBasis(lines.line10, [
      inventory(100, 200),
      other(50, 400),
      other(100, 100),
    ]);
    expect(bases(allocated)).toEqual([100, 440, 110]);
  });
});

describe("Publication 541, examples", () => {
  it("Jo (irs-pub-541-2025::sec::partner-s-gain-or-loss::b01, ::b02): no gain; her basis falls to $4,000", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 2000, basisBefore: 14000, money: 8000 }),
    );
    expect(lines).toMatchObject({ line7: 0, line9: 6000, line10: 2000 });
    expect(basisAfterDistribution(lines, false)).toBe(4000);
    expect(bases(allocateBasis(lines.line10, [other(2000, 3000)]))).toEqual([2000]);
  });

  it("Emily (partner-s-basis-for-distributed::b01, Example 1): her basis for the property is $20,000", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 20000, basisBefore: 30000, money: 4000 }),
    );
    expect(lines.line10).toBe(20000);
    expect(bases(allocateBasis(lines.line10, [other(20000, 20000)]))).toEqual([20000]);
  });

  it("Steve (::b01, Example 2): his basis for the property is limited to $6,000", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 8000, basisBefore: 10000, money: 4000 }),
    );
    expect(lines.line10).toBe(6000);
  });

  it("Eun (::b03, ::b04): property A $44,000, property B $11,000", () => {
    const lines = form7217PartI(
      input({ liquidating: true, partnershipBasisTotal: 15000, basisBefore: 55000 }),
    );
    expect(lines.line10).toBe(55000);
    expect(bases(allocateBasis(lines.line10, [other(5000, 40000), other(10000, 10000)]))).toEqual([
      44000, 11000,
    ]);
  });

  it("Armando (::b05): property C $15,000, property D $5,000", () => {
    const lines = form7217PartI(
      input({ liquidating: true, partnershipBasisTotal: 30000, basisBefore: 20000 }),
    );
    expect(lines.line10).toBe(20000);
    expect(bases(allocateBasis(lines.line10, [other(15000, 15000), other(15000, 5000)]))).toEqual([
      15000, 5000,
    ]);
  });

  it("Chin Ho (::b09, ::b10): $15,500 to allocate, $4,000 to inventory with its section 732(d) adjustment, $11,500 to the other property", () => {
    const lines = form7217PartI(
      input({ liquidating: true, partnershipBasisTotal: 10000, basisBefore: 17000, money: 1500 }),
    );
    expect(lines.line10).toBe(15500);
    const allocated = allocateBasis(lines.line10, [inventory(4000, 4000), other(6000, 9000)]);
    expect(bases(allocated)).toEqual([4000, 11500]);
  });
});

describe("Part I limits", () => {
  it("money above the basis is a gain on line 7, and line 9 is 0", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 500, basisBefore: 3000, money: 5000 }),
    );
    expect(lines).toMatchObject({ line6: 3000, line7: 2000, line9: 0, line10: 0 });
  });

  it("money equal to the basis: no gain, nothing left for the property", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 500, basisBefore: 3000, money: 3000 }),
    );
    expect(lines).toMatchObject({ line7: 0, line9: 0, line10: 0 });
  });

  it("marketable securities count toward the gain on line 7, not against line 9", () => {
    const lines = form7217PartI(
      input({
        partnershipBasisTotal: 9000,
        basisBefore: 10000,
        money: 4000,
        securitiesValue: 8000,
      }),
    );
    expect(lines).toMatchObject({
      line5c: 12000,
      line6: 10000,
      line7: 2000,
      line9: 6000,
      line10: 6000,
    });
  });

  it("a section 737 gain adds to line 9 (irs-7217-inst-2025::sec::line-9::b01)", () => {
    const lines = form7217PartI(
      input({ partnershipBasisTotal: 9000, basisBefore: 5000, money: 1000, section737Gain: 2500 }),
    );
    expect(lines).toMatchObject({ line9: 6500, line10: 6500 });
  });

  it("a liquidating distribution takes line 9 even above line 3; a non-liquidating one the smaller", () => {
    const base = { partnershipBasisTotal: 4000, basisBefore: 9000, money: 1000 };
    expect(form7217PartI(input({ ...base, liquidating: true })).line10).toBe(8000);
    expect(form7217PartI(input(base)).line10).toBe(4000);
  });

  it("each date's basis after the distribution is the next date's line 4", () => {
    const fact = (date: string, money: number, basis: number, liquidating = false) =>
      ({
        k1Key: "k1.partnership.p",
        date,
        completeLiquidation: liquidating,
        section751bSale: false,
        money,
        properties: [
          { description: "Land", kind: "other", partnershipBasis: basis, fairMarketValue: basis },
        ],
      }) satisfies PropertyDistributionFactValue;
    const chain = form7217Chain(20000, [
      fact("2025-03-01", 2000, 5000),
      fact("2025-09-01", 1000, 15000, true),
    ]);
    expect(chain.map((form) => form.partI.line4)).toEqual([20000, 13000]);
    expect(chain[1].partI.line10).toBe(12000);
    expect(chain[1].allocation).toEqual({ kind: "allocated", bases: [12000] });
  });

  /*
   * Law audit 7217-F1: "This section shall not apply to the extent that a
   * distribution is treated as a sale or exchange of property under section
   * 751(b)" (usc-26-2025::sec::s732::e): the basis an exchange leaves comes
   * from its own calculation, so a later date's line 4 is a gap.
   */
  it("a date after a section 751(b) exchange carries its gap from line 4 on", () => {
    const fact = (date: string, section751bSale: boolean, basis: number) =>
      ({
        k1Key: "k1.partnership.p",
        date,
        completeLiquidation: false,
        section751bSale,
        properties: [
          {
            description: "Stock",
            kind: "inventory",
            partnershipBasis: basis,
            fairMarketValue: basis,
          },
        ],
      }) satisfies PropertyDistributionFactValue;
    const chain = form7217Chain(50000, [
      fact("2025-03-01", true, 20000),
      fact("2025-09-01", false, 40000),
    ]);
    expect(chain[0].basisGap).toBeUndefined();
    expect(chain[0].section751bGap).toBeDefined();
    expect(chain[1].basisGap).toContain("2025-03-01");
  });

  it("money stated before a date comes off its line 4; money above the basis is a gain then", () => {
    const fact = (moneyBefore: number) =>
      ({
        k1Key: "k1.partnership.p",
        date: "2025-04-01",
        completeLiquidation: false,
        section751bSale: false,
        moneyBefore,
        properties: [
          { description: "Land", kind: "other", partnershipBasis: 8000, fairMarketValue: 8000 },
        ],
      }) satisfies PropertyDistributionFactValue;
    // The finding's case: $10,000 of basis less $6,000 paid in February leaves $4,000.
    const [form] = form7217Chain(10000, [fact(6000)]);
    expect(form.partI.line4).toBe(4000);
    expect(form.partI.line10).toBe(4000);
    expect(form.earlierGain).toBe(0);
    const [above] = form7217Chain(10000, [fact(12000)]);
    expect(above.partI.line4).toBe(0);
    expect(above.earlierGain).toBe(2000);
  });

  it("line 5b is the securities' value less the section 731(c)(3)(B) reduction (irs-7217-inst-2025::sec::line-5b::b01, irs-1065k1-inst-2025::sec::box-19-distributions::b01)", () => {
    // Land and securities worth 10,000 with a 2,000 reduction; no cash; basis 5,000.
    const [form] = form7217Chain(5000, [
      {
        k1Key: "k1.partnership.p",
        date: "2025-06-01",
        completeLiquidation: false,
        section751bSale: false,
        properties: [
          { description: "Land", kind: "other", partnershipBasis: 1000, fairMarketValue: 1500 },
          {
            description: "Listed shares",
            kind: "marketable_security",
            partnershipBasis: 4000,
            fairMarketValue: 10000,
            section731cReduction: 2000,
          },
        ],
      },
    ]);
    expect(form.partI).toMatchObject({ line5b: 8000, line5c: 8000, line6: 5000, line7: 3000 });
  });

  it("a reduction above the value leaves line 5b at 0, not below", () => {
    const [form] = form7217Chain(5000, [
      {
        k1Key: "k1.partnership.p",
        date: "2025-06-01",
        completeLiquidation: false,
        section751bSale: false,
        properties: [
          {
            description: "Listed shares",
            kind: "marketable_security",
            partnershipBasis: 4000,
            fairMarketValue: 3000,
            section731cReduction: 3500,
          },
          { description: "Land", kind: "other", partnershipBasis: 1000, fairMarketValue: 1500 },
        ],
      },
    ]);
    expect(form.partI).toMatchObject({ line5b: 0, line7: 0 });
  });
});

describe("Allocation limits", () => {
  const sumOf = (outcome: ReturnType<typeof allocateBasis>) =>
    outcome.kind === "allocated" ? sum(...outcome.bases) : undefined;

  it("column (e) always adds to the basis allocated", () => {
    const properties = [inventory(700, 650), other(1200, 4000), other(800, 300), other(333, 1000)];
    for (const basis of [0, 1, 500, 700, 1999, 2400, 3033, 5000, 12345]) {
      expect(sumOf(allocateBasis(basis, properties))).toBe(basis);
    }
  });

  it("a hot asset never takes more than the partnership's basis, and a shortfall decreases it by depreciation first", () => {
    const allocated = allocateBasis(900, [
      inventory(600, 400),
      inventory(500, 500),
      other(300, 900),
    ]);
    expect(bases(allocated)).toEqual([400, 500, 0]);
  });

  it("a decrease larger than the depreciation shares the rest by the bases as decreased", () => {
    // Decrease 1,200: 200 of depreciation on the first, then 1,000 by bases 1,800 and 1,200 (600 and 400).
    expect(bases(allocateBasis(2000, [other(2000, 1800), other(1200, 1500)]))).toEqual([1200, 800]);
  });

  it("hot assets take both decrease steps: depreciation first, then the rest by the bases as decreased (irs-pub-541-2025::sec::partner-s-basis-for-distributed::b04, ::b05)", () => {
    /*
     * Basis 5,000 less 1,000 cash leaves 4,000 against hot-asset bases of 5,000: a decrease of 1,000.
     * The inventory's 500 of depreciation first (3,000 to 2,500), then 500 by bases 2,500 and 2,000.
     */
    const receivable: AllocationProperty = {
      kind: "unrealized_receivable",
      partnershipBasis: 2000,
      fairMarketValue: 2000,
    };
    expect(
      bases(allocateBasis(4000, [inventory(3000, 2500), receivable, other(1000, 5000)])),
    ).toEqual([2222, 1778, 0]);
  });

  it("an increase smaller than the appreciation goes in proportion to the appreciation", () => {
    // Increase 300 against appreciation 400 and 200.
    expect(bases(allocateBasis(1300, [other(500, 900), other(500, 700)]))).toEqual([700, 600]);
  });

  it("basis left after hot assets with no other property is a capital loss the engine does not report", () => {
    expect(allocateBasis(5000, [inventory(1000, 3000)]).kind).toBe("unsupported");
  });

  it("an increase by value with every value $0 has no proportion", () => {
    expect(allocateBasis(500, [other(100, 0), other(100, 0)]).kind).toBe("unsupported");
  });
});
