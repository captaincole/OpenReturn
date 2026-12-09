/*
 * FTB 3805V's reads of the return (figures.ts, sectionAReads.ts): the
 * business and nonbusiness sort, the gaps, the itemized adjustment and the
 * suspension test, on small hand-made reads. The base is the made-up taxpayer
 * masema (tests/scenarios/synthetic/masema).
 */

import { describe, expect, it } from "vitest";
import type { CaNolCarryoverRow } from "../../../../../src/facts/index.js";
import {
  carryoverDeductions,
  deductionOf,
  ITEMIZED_REFIGURE_GAP,
  itemizedAdjustment,
  mtiOf,
  suspendedOf,
  type Info,
  type Read,
} from "../../../../../src/state/ca/3805v/figures.js";
import {
  currentDisasterOf,
  partIILinesOf,
  totalsOf,
} from "../../../../../src/state/ca/3805v/partsReads.js";
import { FORM_540NR_GAP } from "../../../../../src/state/ca/3805v/resolveInfo.js";
import {
  CAPITAL_LIST_GAP,
  DISASTER_2025_GAP,
  LINE_16_CASUALTY_GAP,
  nonbusinessDeductions,
  sectionALinesOf,
} from "../../../../../src/state/ca/3805v/sectionAReads.js";
import {
  SECTION_1231_ROW,
  type ScheduleDCaFigures,
} from "../../../../../src/state/ca/schedule-d-ca/lines.js";
import type { Unsupported } from "../../../../../src/types.js";

const ROWS: CaNolCarryoverRow[] = [
  { yearOfLoss: 2020, type: "GEN", initialLoss: 95000, carryoverFrom2024: 68000 },
  { yearOfLoss: 2018, code: "107", type: "DIS", initialLoss: 40000, carryoverFrom2024: 22000 },
];

const CAPITAL: ScheduleDCaFigures = {
  gap: undefined,
  line1: [],
  line2Loss: undefined,
  line2Gain: undefined,
  line3: 600,
  line4: 4600,
  line5: 9000,
  line6: undefined,
  line7: 9000,
  line8: -4400,
  line9: 3000,
  line11: -3000,
};

const info = (
  change: Partial<NonNullable<Info["form3805v"]>> = {},
  extra: Partial<Info> = {},
): Info => ({
  mustFile: {},
  filingStatus: "single",
  increasedStandardDeduction: false,
  form3805v: { priorRows: ROWS, capital: CAPITAL, lossFromPassThrough: false, ...change },
  ...extra,
});

const READ: Read = {
  "form-1040.line.11b": 81300,
  "form-540.line.17_ca_agi": 2706,
  "form-540.line.18_deductions": 5706,
  "schedule-ca.0.line.2b_federal": 900,
  "schedule-ca.0.line.3b_federal": 1400,
  "schedule-ca.0.line.7a_federal": -3000,
};

const gapOf = (value: unknown) => (value as Unsupported).reason;

function lines(read: Read = READ, figures: Info = info()) {
  const result = sectionALinesOf(read, figures);
  if (result === undefined || "unsupported" in result) throw new Error("Section A did not figure");
  return result;
}

describe("Section A reads", () => {
  it("masema: interest and dividends are nonbusiness income, the standard deduction a nonbusiness deduction", () => {
    expect(lines()).toMatchObject({
      line4: 9000,
      line5: 4600,
      line8: 5706,
      line9: 2300,
      line23: 78594,
    });
  });

  it("gambling winnings count as nonbusiness income (line 8b)", () => {
    const read = {
      ...READ,
      "schedule-ca.2.line.b9a_federal": 700,
      "schedule-ca.1.line.b8b_federal": 700,
    };
    expect(lines(read).line9).toBe(3000);
  });

  it("other income the instructions do not sort is a gap on line 9", () => {
    const read = {
      ...READ,
      "schedule-ca.2.line.b9a_federal": 500,
      "schedule-ca.1.line.b8c_federal": 500,
    };
    expect(gapOf(lines(read).line9)).toMatch(/does not sort|do not sort/);
    expect(lines(read).line6).toBe(4400);
  });

  it("an IRA deduction is a nonbusiness deduction; self-employment tax is not", () => {
    const read = {
      ...READ,
      "schedule-1.1.line.26": 7500,
      "schedule-ca.3.line.c26_federal": 7500,
      "schedule-ca.2.line.c20_federal": 7000,
      "schedule-ca.2.line.c15_federal": 500,
    };
    expect(lines(read).line8).toBe(12706);
  });

  it("an itemizer's unreimbursed employee expenses are a gap on line 8", () => {
    const read = {
      ...READ,
      "schedule-ca.5.page2.total_itemized_29": 5706,
      "schedule-ca.5.page2.job_expenses_19": 900,
    };
    expect(gapOf(lines(read).line8)).toMatch(/employee expenses/);
  });

  it("an itemizer's casualty loss: line 3b is the gap and stops Part I", () => {
    const read = {
      ...READ,
      "schedule-ca.5.page2.total_itemized_29": 5706,
      "schedule-ca.5.page2.casualty_15_federal": 2000,
    };
    expect(gapOf(lines(read).line3b)).toBe(DISASTER_2025_GAP);
    expect(lines(read).line4).toBeUndefined();
  });

  it("a Schedule D-1 section 1231 gain is a business capital gain", () => {
    const row = {
      description: SECTION_1231_ROW,
      salesPrice: undefined,
      basis: undefined,
      loss: undefined,
      gain: 1500,
      gap: undefined,
      waits: false,
    };
    const capital = { ...CAPITAL, line1: [row], line4: 6100, line8: -2900, line11: -2900 };
    const read = { ...READ, "schedule-ca.0.line.7a_federal": -2900 };
    expect(lines(read, info({ capital }))).toMatchObject({ line5: 4600, line14: 1500 });
  });

  it("a capital amount Schedule D (540) does not list is a gap on lines 4 to 19", () => {
    const read = { ...READ, "schedule-ca.0.line.7a_federal": -1000 };
    expect(gapOf(lines(read).line4)).toBe(CAPITAL_LIST_GAP);
    expect(gapOf(lines(read).line19)).toBe(CAPITAL_LIST_GAP);
  });

  it("Form 540NR: Section A is blank and the carryovers are the gap", () => {
    const figures = info({ gap: FORM_540NR_GAP });
    expect(sectionALinesOf(READ, figures)).toBeUndefined();
    expect(gapOf(carryoverDeductions(READ, figures))).toBe(FORM_540NR_GAP);
  });

  it("with the federal increased standard deduction, line 18 is a gap", () => {
    const read = { ...READ, "form-540.line.18_deductions": undefined };
    expect(gapOf(deductionOf(read, info({}, { increasedStandardDeduction: true })))).toMatch(
      /increased standard/,
    );
  });
});

describe("a casualty loss with line 3a positive", () => {
  /*
   * Itemized deductions of 1,706 hold a 2,000 casualty loss; line 3a is 2,706 - 1,706 = 1,000.
   * No capital loss deduction (7a = 0), so Part II line 5 does not need to refigure the 10% casualty floor.
   */
  const read: Read = {
    ...READ,
    "schedule-ca.0.line.7a_federal": 0,
    "form-540.line.18_deductions": 1706,
    "schedule-ca.5.page2.total_itemized_29": 1706,
    "schedule-ca.5.page2.casualty_15_federal": 2000,
  };

  it("no 2025 disaster loss reaches Part III: line 3 blank, line 6 the disaster rows' column (h)", () => {
    expect(currentDisasterOf(read, info())).toBe(0);
    expect(lines(read)).toMatchObject({ line3a: 0, line25: 0 });
    const totals = totalsOf(read, info());
    if (totals === undefined || "unsupported" in totals) throw new Error("totals did not figure");
    // The 2018 disaster row of 22,000 is used in full against the MTI.
    expect(totals.line6).toBe(0);
  });

  it("with no prior row, Part II is blank, not the gap", () => {
    expect(partIILinesOf(read, info({ priorRows: [] }))).toBeUndefined();
  });

  it("line 3a negative: the casualty loss is still the gap", () => {
    const loss = { ...read, "form-540.line.17_ca_agi": 1000 };
    expect(gapOf(currentDisasterOf(loss, info()))).toBe(DISASTER_2025_GAP);
  });
});

describe("Part II line 5, the itemized adjustment", () => {
  const itemizing = { ...READ, "schedule-ca.5.page2.total_itemized_29": 5706 };

  it("0 without itemized deductions or without a capital loss deduction", () => {
    expect(itemizedAdjustment(READ, info(), 5706, 3000)).toBe(0);
    expect(itemizedAdjustment(itemizing, info(), 5706, 0)).toBe(0);
  });

  it("0 when no itemized deduction depends on AGI", () => {
    expect(itemizedAdjustment(itemizing, info(), 5706, 3000)).toBe(0);
  });

  it.each([
    ["medical expenses", { "schedule-a.0.line.4_net_medical_dental": 1200 }],
    ["the 2% floor", { "schedule-ca.5.page2.job_expenses_22_total": 400 }],
    ["gifts above 20% of AGI", { "schedule-a.0.line.14_total_gifts": 20000 }],
    ["the itemized deduction limitation", { "form-1040.line.11b": 251000 }],
  ])("the gap with %s", (_, change) => {
    expect(gapOf(itemizedAdjustment({ ...itemizing, ...change }, info(), 5706, 3000))).toBe(
      ITEMIZED_REFIGURE_GAP,
    );
  });
});

describe("the suspension test", () => {
  const high = { "form-1040.line.11b": 1_200_000, "schedule-ca.0.line.b3_federal": 1_100_000 };

  it("not read below $1,000,000 of modified AGI", () => {
    expect(suspendedOf({ ...high, "form-1040.line.11b": 999_999 }, info())).toBe(false);
  });

  it("business income and modified AGI each $1,000,000 or more: suspended", () => {
    expect(suspendedOf(high, info())).toBe(true);
  });

  it("business income below $1,000,000: not suspended", () => {
    expect(suspendedOf({ ...high, "schedule-ca.0.line.b3_federal": 900_000 }, info())).toBe(false);
  });

  it("Schedule E lines 26, 32 and 40 count", () => {
    const read = {
      ...high,
      "schedule-ca.0.line.b3_federal": 600_000,
      "schedule-e.0.line.26_total_income_or_loss": 400_000,
    };
    expect(suspendedOf(read, info())).toBe(true);
  });

  it("schedule-ca-F1: modified AGI adds back the federal NOL deduction (Schedule 1 line 8a)", () => {
    // $1,100,000 of business income, a $200,000 federal NOL: federal AGI $900,000, modified AGI $1,100,000.
    const read = {
      "form-1040.line.11b": 900_000,
      "schedule-1.0.line.8a": 200_000,
      "schedule-ca.0.line.b3_federal": 1_100_000,
    };
    expect(suspendedOf(read, info())).toBe(true);
  });

  it("a California adjustment on Schedule CA line 5 is a gap", () => {
    expect(
      gapOf(suspendedOf({ ...high, "schedule-ca.0.line.b5_subtractions": 10 }, info())),
    ).toMatch(/Schedule CA line 5/);
  });
});

/*
 * schedule-ca-F27: Part II line 1 is "Form 540, line 17" less line 18, and
 * only lines 9b1 and 9b2 are added back (lines 3 and 4,
 * ca-3805v-inst-2025::sec::part-ii-modified-taxable-income-mti::b01, ::b02):
 * the FTB 3805Z, 3807 or 3809 deduction on line 9b3 stays out of the MTI.
 */
describe("the MTI after line 9b3 (schedule-ca-F27)", () => {
  it("$100,000 of income all taken by a $100,000 enterprise zone NOL: MTI 0", () => {
    const read: Read = {
      "form-1040.line.11b": 100000,
      "form-540.line.18_deductions": 0,
      "schedule-ca.2.line.b9b3_subtractions": 100000,
    };
    expect(mtiOf(read, info())).toBe(0);
  });

  it("with no line 9b3: MTI is the $100,000", () => {
    const read: Read = { "form-1040.line.11b": 100000, "form-540.line.18_deductions": 0 };
    expect(mtiOf(read, info())).toBe(100000);
  });
});

describe("3805v-F2: waiting upstream values in MTI and suspension test", () => {
  it("mtiOf returns undefined while Schedule CA Part I waits", () => {
    const read: Read = { "form-1040.line.11b": 100000, "form-540.line.18_deductions": 5706 };
    expect(mtiOf(read, info({}, { caK1ScheduleEAdjustment: "waits" }))).toBeUndefined();
    expect(mtiOf(read, info({}, { caTreasuryInterest: "waits" }))).toBeUndefined();
  });

  it("mtiOf returns undefined while a filing 9b3 zone-NOL form waits", () => {
    const read: Read = { "form-1040.line.11b": 100000, "form-540.line.18_deductions": 5706 };
    const waitingEz = info(
      {},
      {
        mustFile: {
          "form-3805z": {
            decisionKey: "decisions.scope.must_file_3805z",
            value: true,
            derivation: undefined,
          },
        },
      },
    );
    expect(mtiOf(read, waitingEz)).toBeUndefined();
  });

  it("suspendedOf returns undefined while Schedule D-1 section 1231 gain waits", () => {
    const high: Read = {
      "form-1040.line.11b": 1_200_000,
      "schedule-ca.0.line.b3_federal": 600_000,
    };
    const waiting1231 = info({}, { californiaSection1231Gain: { differs: false, waits: true } });
    expect(suspendedOf(high, waiting1231)).toBeUndefined();
  });

  it("suspendedOf returns undefined while Schedule CA Part I or filed Schedule E lines wait", () => {
    const high: Read = {
      "form-1040.line.11b": 1_200_000,
      "schedule-ca.0.line.b3_federal": 600_000,
    };
    expect(suspendedOf(high, info({}, { caK1ScheduleEAdjustment: "waits" }))).toBeUndefined();
    expect(
      suspendedOf(
        high,
        info(
          {},
          {
            mustFile: {
              "schedule-e": {
                decisionKey: "decisions.scope.must_file_schedule_e",
                value: true,
                derivation: undefined,
              },
            },
            partIInUse: true,
          },
        ),
      ),
    ).toBeUndefined();
    expect(
      suspendedOf(
        high,
        info(
          {},
          {
            mustFile: {
              "schedule-e": {
                decisionKey: "decisions.scope.must_file_schedule_e",
                value: true,
                derivation: undefined,
              },
            },
            farmRentalInUse: true,
          },
        ),
      ),
    ).toBeUndefined();
  });
});

describe("3805v-F3: Form 4684 Section B losses in disasterLossOf", () => {
  const sectionBWith = (
    partII: Partial<{
      line31: number;
      line32: number;
      line38a: number;
      line38b: number;
      line39: number;
    }>,
    extra: Partial<{ gap: string; waits: boolean }> = {},
  ): NonNullable<Info["form4684SectionB"]> => ({
    partsI: [],
    partII: {
      line29: [],
      line30: { businessLoss: 0, incomeProducingLoss: 0, gain: 0 },
      line31: partII.line31,
      line32: partII.line32,
      line33: undefined,
      line34: [],
      line35: { businessLoss: 0, incomeProducingLoss: 0 },
      line36: 0,
      line37: 0,
      line38a: partII.line38a,
      line38b: partII.line38b,
      line39: partII.line39,
    },
    gap: extra.gap,
    waits: extra.waits ?? false,
  });

  it("business casualty loss (ordinary < 0) triggers DISASTER_2025_GAP even for a non-itemizer", () => {
    const figures = info({}, { form4684SectionB: sectionBWith({ line31: -100000 }) });
    expect(gapOf(lines(READ, figures).line3b)).toBe(DISASTER_2025_GAP);
    expect(gapOf(currentDisasterOf(READ, figures))).toBe(DISASTER_2025_GAP);
  });

  it("itemized income-producing casualty loss (Form 4684 or Form 4797 line 18a) triggers DISASTER_2025_GAP", () => {
    const itemizing = { ...READ, "schedule-ca.5.page2.total_itemized_29": 5706 };
    const from4684 = info({}, { form4684SectionB: sectionBWith({ line32: 20000 }) });
    expect(gapOf(currentDisasterOf(itemizing, from4684))).toBe(DISASTER_2025_GAP);
    expect(currentDisasterOf(READ, from4684)).toBe(0);

    const from4797 = {
      ...itemizing,
      "form-4797.0.line.18a_loss_form_4684_income_producing": 15000,
    };
    expect(gapOf(currentDisasterOf(from4797, info()))).toBe(DISASTER_2025_GAP);
  });

  it("waits when Form 4684 Section B is waiting and line 3a is negative", () => {
    const waiting = info({}, { form4684SectionB: sectionBWith({}, { waits: true }) });
    expect(currentDisasterOf(READ, waiting)).toBeUndefined();
    expect(sectionALinesOf(READ, waiting)).toBeUndefined();
  });
});

describe("3805v-F4: IRC § 165(c)(2) income-producing casualty/theft losses excluded from line 8", () => {
  const itemizing = {
    ...READ,
    "form-540.line.18_deductions": 30000,
    "schedule-ca.5.page2.total_itemized_28": 30000,
    "schedule-ca.5.page2.total_itemized_29": 30000,
  };
  const sectionBIncomeProducing = (
    line32?: number,
    line38b?: number,
  ): NonNullable<Info["form4684SectionB"]> => ({
    partsI: [],
    partII: {
      line29: [],
      line30: { businessLoss: 0, incomeProducingLoss: 0, gain: 0 },
      line31: undefined,
      line32,
      line33: undefined,
      line34: [],
      line35: { businessLoss: 0, incomeProducingLoss: 0 },
      line36: 0,
      line37: 0,
      line38a: undefined,
      line38b,
      line39: undefined,
    },
    gap: undefined,
    waits: false,
  });

  it("subtracts Form 4684 lines 32/38b and Form 4797 line 18a losses when itemizing", () => {
    const from4684 = info({}, { form4684SectionB: sectionBIncomeProducing(12000, 8000) });
    expect(nonbusinessDeductions(itemizing, from4684, 30000)).toBe(10000);
    // Standard deduction filer: not subtracted.
    expect(nonbusinessDeductions(READ, from4684, 5706)).toBe(5706);

    const from4797 = {
      ...itemizing,
      "form-4797.0.line.18a_loss_form_4684_income_producing": 5000,
    };
    expect(nonbusinessDeductions(from4797, info(), 30000)).toBe(25000);
  });

  it("guards when Schedule CA line 16 has California adjustments or line 29 high-AGI limitation applies", () => {
    const from4684 = info({}, { form4684SectionB: sectionBIncomeProducing(20000) });
    const withLine16Adj = {
      ...itemizing,
      "schedule-ca.5.page2.other_deductions_16_subtractions": 1000,
    };
    expect(gapOf(nonbusinessDeductions(withLine16Adj, from4684, 30000))).toBe(LINE_16_CASUALTY_GAP);

    const withLine29Limit = {
      ...itemizing,
      "schedule-ca.5.page2.total_itemized_28": 35000,
      "schedule-ca.5.page2.total_itemized_29": 30000,
    };
    expect(gapOf(nonbusinessDeductions(withLine29Limit, from4684, 30000))).toBe(
      LINE_16_CASUALTY_GAP,
    );
  });
});

describe("3805v-F5: Schedule E nonbusiness income on line 9", () => {
  it("guards when Schedule E carries royalties, trust/estate income, or REMIC income", () => {
    for (const field of [
      "schedule-e.0.line.23b_total_royalties",
      "schedule-e.1.line.37_total_estate_trust_income",
      "schedule-e.1.line.39_remic_income_combined",
    ]) {
      const read = { ...READ, [field]: 15000 };
      expect(gapOf(lines(read).line9)).toMatch(/Schedule E/);
    }
  });

  it("guards when Schedule E has a non-trade-or-business rental or portfolio royalty", () => {
    const figures = info(
      {},
      {
        rentalProperties: [
          {
            factKey: "rental.condo",
            column: "a",
            value: {
              propertyType: "single_family",
              address: { street: "123 Main St", city: "Oroville", state: "CA", zip: "95965" },
              rentsReceived: 15000,
              tradeOrBusiness: false,
            } as NonNullable<Info["rentalProperties"]>[number]["value"],
          },
        ],
      },
    );
    expect(gapOf(lines(READ, figures).line9)).toMatch(/Schedule E/);
  });
});

describe("3805v-F6: business capital losses and capital loss carryover split", () => {
  it("puts a stated business capital loss carryover on line 13 rather than line 4", () => {
    const row = {
      description: SECTION_1231_ROW,
      salesPrice: undefined,
      basis: undefined,
      loss: undefined,
      gain: 10000,
      gap: undefined,
      waits: false,
    };
    const capital: ScheduleDCaFigures = {
      gap: undefined,
      line1: [row],
      line2Loss: undefined,
      line2Gain: undefined,
      line3: undefined,
      line4: 10000,
      line5: undefined,
      line6: 10000,
      line7: 10000,
      line8: 0,
      line9: undefined,
      line11: 0,
    };
    const read = { ...READ, "schedule-ca.0.line.7a_federal": 0 };
    const figures = info({ capital, businessCapitalLossCarryover: 10000 });
    expect(lines(read, figures)).toMatchObject({
      line4: 0,
      line5: 0,
      line13: 10000,
      line14: 10000,
      line16: 0,
      line22: 0,
    });
  });

  it("guards lines 4 and 13 when a capital loss carryover has no stated business/nonbusiness split", () => {
    const capital: ScheduleDCaFigures = { ...CAPITAL, line5: 5000, line6: 4000, line7: 9000 };
    const figures = info({ capital });
    expect(gapOf(lines(READ, figures).line4)).toMatch(/carryover/);
    expect(gapOf(lines(READ, figures).line13)).toMatch(/carryover/);
  });

  it("moves a stated current-year business capital loss from line 4 to line 13", () => {
    const figures = info({ businessCapitalNet: -4000 });
    expect(lines(READ, figures)).toMatchObject({
      line4: 5000,
      line13: 4000,
    });
  });
});

describe("3805v-F10: Part II line 5 itemizedAdjustment edge cases", () => {
  const itemizing = { ...READ, "schedule-ca.5.page2.total_itemized_29": 5706 };

  it("does not skip refigure when federal NOL deduction on Schedule 1 line 8a changes AGI", () => {
    const read = {
      ...itemizing,
      "schedule-1.0.line.8a": 50000,
      "schedule-a.0.line.4_net_medical_dental": 1200,
    };
    expect(gapOf(itemizedAdjustment(read, info(), 5706, 0))).toBe(ITEMIZED_REFIGURE_GAP);
  });

  it("includes federal NOL deduction in line 29 threshold check", () => {
    const read = {
      ...itemizing,
      "form-1040.line.11b": 220000,
      "schedule-1.0.line.8a": 40000,
    };
    expect(gapOf(itemizedAdjustment(read, info(), 5706, 0))).toBe(ITEMIZED_REFIGURE_GAP);
  });

  it.each([
    ["Schedule CA line 15 casualty loss", { "schedule-ca.5.page2.casualty_15_federal": 20000 }],
    ["CA-only medical addition", { "schedule-ca.4.page2.medical_line4_additions": 1000 }],
    [
      "CA-only charitable carryover addition",
      { "schedule-ca.5.page2.charity_14_additions": 20000 },
    ],
    [
      "charitable deduction at exactly 20% of AGI (26 CFR § 1.172-5(a)(2)(ii) Ex. 1)",
      { "form-1040.line.11b": 7000, "schedule-a.0.line.14_total_gifts": 1400 },
    ],
  ])("guards for %s", (_, change) => {
    expect(gapOf(itemizedAdjustment({ ...itemizing, ...change }, info(), 5706, 2000))).toBe(
      ITEMIZED_REFIGURE_GAP,
    );
  });
});
