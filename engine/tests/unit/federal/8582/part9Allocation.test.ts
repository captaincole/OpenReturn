/*
 * Form 8582 Parts VII to IX with a rental's Form 4797 amounts, the gaps and
 * the copies. Made-up numbers worked by hand from the instructions
 * (irs-8582-inst-2025): parts-viii-and-ix::b01 (Part IX for losses on two or
 * more forms), part-ix-activities-with-losses-reported-on-two::b02 (one copy of
 * Part IX for each activity), part-viii-allowed-losses::b01 (Part VIII when one
 * form reports the whole loss). The instructions give no rule for a part with
 * more rows than it prints (QUESTIONS.md): the form is a gap then.
 */

import { describe, expect, it } from "vitest";
import type { RentalFactValue } from "../../../../src/facts/index.js";
import {
  form4797AmountsOf,
  form4797GapOf,
  MORE_ROWS_THAN_PRINTED,
  rowsOverflowGap,
  withOtherForms,
  type ActivitiesInfo,
  type OtherFormAmount,
  type PassiveActivity,
} from "../../../../src/federal/8582/activities.js";
import {
  allocateAllLosses,
  allocateLosses,
  part7OverflowGap,
} from "../../../../src/federal/8582/allocation.js";
import { form8582CopyCount } from "../../../../src/federal/8582/copies.js";
import { MAGI_WITH_FORM_4797_GAP, magiWithK1Gap } from "../../../../src/federal/8582/magiGap.js";
import { part9Blocks } from "../../../../src/federal/8582/part9.js";
import type { PropertyColumn } from "../../../../src/federal/schedule-e/filingInfo.js";

const passiveRow = (
  factKey: string,
  column: PropertyColumn | undefined,
  amounts: Partial<Pick<PassiveActivity, "netIncome" | "netLoss" | "priorUnallowedLoss">>,
  others: OtherFormAmount[] = [],
  part: "part4" | "part5" = "part5",
): PassiveActivity =>
  withOtherForms(
    {
      factKey,
      column,
      part,
      name: factKey,
      netIncome: amounts.netIncome ?? 0,
      netLoss: amounts.netLoss ?? 0,
      priorUnallowedLoss: amounts.priorUnallowedLoss ?? 0,
    },
    others,
  );

const partI = (net: number): OtherFormAmount => ({ form: "form4797_part_i", net });
const partII = (net: number): OtherFormAmount => ({ form: "form4797_part_ii", net });

/*
 * The scenario mierin's rows. A (Part IV): $6,000 + a $2,000 Part II gain. B
 * (Part V): −$9,000, $3,000 carried, Part I −$1,500, Part II −$800. C (Part V):
 * $2,000, $1,500 carried, Part I −$3,000. Line 3 = 8,000 − 14,300 − 3,000 −
 * 4,500 + 2,000 = −8,800; no Part II (line 1d is income).
 */
const DUPLEX = passiveRow("A", "a", { netIncome: 6000 }, [partII(2000)], "part4");
const CONDO = passiveRow("B", "b", { netLoss: 9000, priorUnallowedLoss: 3000 }, [
  partI(-1500),
  partII(-800),
]);
const COTTAGE = passiveRow("C", "c", { netIncome: 2000, priorUnallowedLoss: 1500 }, [partI(-3000)]);
const MIERIN = { part4: [DUPLEX], part5: [CONDO, COTTAGE] };

describe("Form 8582 Parts VII to IX for two activities with losses on two or more forms", () => {
  const allocation = allocateAllLosses(MIERIN, -8800, 0);

  it("Part VII: 14,300 and 2,500 of 16,800 share 8,800: 0.85119 → 7,490, 0.14881 → 1,310", () => {
    expect(allocation?.part7.map((row) => [row.loss, row.ratio, row.unallowed])).toEqual([
      [14300, "0.85119", 7490],
      [2500, "0.14881", 1310],
    ]);
    expect(allocation?.part7.map((row) => row.lossForms)).toEqual([
      ["schedule", "form4797_part_i", "form4797_part_ii"],
      ["schedule", "form4797_part_i"],
    ]);
  });

  it("Part VIII holds neither; Part IX holds both, in Part VII's order", () => {
    expect(allocation?.part8).toEqual([]);
    expect(allocation?.part9?.map((activity) => activity.factKey)).toEqual(["B", "C"]);
  });

  it("B: 12,000, 1,500, 800; ratios 0.83916, 0.10490, 0.05594; unallowed 6,285, 786, 419", () => {
    const blocks = allocation?.part9?.[0].blocks ?? [];
    expect(
      blocks.map((block) => [block.difference, block.ratio, block.unallowed, block.allowed]),
    ).toEqual([
      [12000, "0.83916", 6285, 5715],
      [1500, "0.10490", 786, 714],
      [800, "0.05594", 419, 381],
    ]);
  });

  it("C: Schedule E's income covers its carried loss, so column (b) and (d) are 0 (part-ix::b01)", () => {
    const blocks = allocation?.part9?.[1].blocks ?? [];
    expect(
      blocks.map((block) => [
        block.line1a,
        block.line1b,
        block.difference,
        block.ratio,
        block.unallowed,
        block.allowed,
      ]),
    ).toEqual([
      [1500, 2000, 0, "0.00000", 0, 1500],
      [3000, 0, 3000, "1.00000", 1310, 1690],
    ]);
  });

  it("the allowed losses add to line 11: 10,000 (lines 1a and 2a)", () => {
    const allowed = (allocation?.part9 ?? []).flatMap((activity) =>
      activity.blocks.map((block) => block.allowed),
    );
    expect(allowed.reduce((total, value) => total + value, 0)).toBe(10000);
  });
});

describe("Form 8582 Part VIII for a loss on one other form", () => {
  it("$1,000 of Schedule E income and a $4,500 Form 4797 loss (part-iv-2::b02): Part VIII on Form 4797", () => {
    const rental = passiveRow("R", "a", { netIncome: 1000 }, [partI(-4500)]);
    const other = passiveRow("S", "b", { netIncome: 1500 });
    const allocation = allocateAllLosses({ part4: [], part5: [rental, other] }, -2000, 0);
    expect(allocation?.part9).toBeUndefined();
    expect(allocation?.part8).toEqual([
      {
        factKey: "R",
        column: "a",
        name: "R",
        loss: 4500,
        unallowed: 2000,
        allowed: 2500,
        lossForm: "form4797_part_i",
      },
    ]);
  });
});

describe("Form 8582 Part IX limits", () => {
  it.each([
    [[5000, 2500, 1250], 3333],
    [[1, 1, 1], 2],
    [[999, 1], 1000],
    [[700, 300], 1],
  ])(
    "losses %j sharing %i: ratios total 1.00000, column (d) totals the share, (d) + (e) = line 1a",
    (losses, share) => {
      const blocks = part9Blocks(
        losses.map((loss, index) => ({
          form: index === 0 ? "schedule" : "form4797_part_i",
          line1a: loss,
          line1b: 0,
        })),
        share,
      );
      const scaled = blocks.map((block) => Number(block.ratio.replace(".", "")));
      expect(scaled.reduce((total, value) => total + value, 0)).toBe(100000);
      expect(blocks.reduce((total, block) => total + block.unallowed, 0)).toBe(share);
      for (const block of blocks) expect(block.unallowed + block.allowed).toBe(block.line1a);
    },
  );
});

describe("Form 8582 rows from Form 4797 and the gaps", () => {
  const property = (
    factKey: string,
    column: PropertyColumn,
    value: Partial<RentalFactValue> = {},
  ) => ({
    factKey,
    column,
    passive: true,
    value: {
      propertyType: "single_family",
      activeParticipation: false,
      ...value,
    } as RentalFactValue,
  });

  it("Form 4797's total less its Part I amount is Part II", () => {
    const info: ActivitiesInfo = {
      form4797Activities: {
        amounts: [{ key: "rental.property.b", ordinary: -800, total: -2300 }],
        section1231: [{ key: "rental.property.b", amount: -1500 }],
        waiting: false,
      },
    };
    expect(form4797AmountsOf(info, "rental.property.b")).toEqual([partI(-1500), partII(-800)]);
    expect(form4797AmountsOf(info, "rental.property.c")).toEqual([]);
    expect(form4797AmountsOf({}, "rental.property.b")).toEqual([]);
  });

  it("a Form 4797 that cannot be figured is a gap when a passive rental sold property", () => {
    const amounts = [{ key: "rental.property.b", ordinary: 0, total: 0 }];
    const gapInfo = (passive: boolean): ActivitiesInfo => ({
      rentalProperties: [{ ...property("rental.property.b", "b"), passive }],
      form4797Activities: { amounts, totalGap: "a sale with no price.", waiting: false },
    });
    expect(form4797GapOf(gapInfo(true))).toBe("Form 4797: a sale with no price.");
    expect(form4797GapOf(gapInfo(false))).toBeUndefined();
  });

  const k1Rows = (count: number): PassiveActivity[] =>
    Array.from({ length: count }, (_, index) =>
      passiveRow(`k1.${index}`, undefined, { netLoss: 1000 }),
    );

  it("six Part V rows are more than the form prints: a gap; five are not", () => {
    const info = (count: number): ActivitiesInfo => ({
      filingStatus: "single",
      passiveK1Activities: { rows: k1Rows(count), settled: true },
    });
    expect(rowsOverflowGap(info(6), () => undefined)).toBe(MORE_ROWS_THAN_PRINTED("Part V"));
    expect(rowsOverflowGap(info(5), () => undefined)).toBeUndefined();
  });

  it("three Part IV and three Part V losses are six Part VII rows: Parts VI to IX are a gap", () => {
    const info: ActivitiesInfo = {
      filingStatus: "single",
      rentalProperties: (["a", "b", "c"] as const).map((column) =>
        property(`rental.property.${column}`, column, { activeParticipation: true }),
      ),
      passiveK1Activities: { rows: k1Rows(3), settled: true },
    };
    const read = (fieldId: string) =>
      ({
        "schedule-e.0.line.21_income_or_loss_a": -2000,
        "schedule-e.0.line.21_income_or_loss_b": -2000,
        "schedule-e.0.line.21_income_or_loss_c": -2000,
        "form-8582.0.line.3_combined": -9000,
        "form-8582.0.line.9_special_allowance": 0,
      })[fieldId];
    expect(
      rowsOverflowGap(info, (column) => read(`schedule-e.0.line.21_income_or_loss_${column}`)),
    ).toBeUndefined();
    expect(part7OverflowGap(read, info)).toBe(MORE_ROWS_THAN_PRINTED("Part VII"));
  });

  it("allocateLosses stays undefined past five Part VII rows; allocateAllLosses gives them all", () => {
    const rows = k1Rows(6);
    expect(allocateLosses({ part4: [], part5: rows }, -6000, 0)).toBeUndefined();
    expect(allocateAllLosses({ part4: [], part5: rows }, -6000, 0)?.part7).toHaveLength(6);
  });

  it("line 6 is a gap with a passive rental's Form 4797 amount when Part II applies", () => {
    const info = (total: number) => ({
      rentalProperties: [property("rental.property.a", "a")],
      form4797Activities: { amounts: [{ key: "rental.property.a", total }] },
      filingStatus: "single",
    });
    const read = (fieldId: string) =>
      fieldId === "form-8582.0.line.3_combined"
        ? -5000
        : fieldId === "form-8582.0.line.1d_rental_combined"
          ? -3000
          : undefined;
    expect(magiWithK1Gap(read, info(-1500))).toMatchObject({ reason: MAGI_WITH_FORM_4797_GAP });
    expect(magiWithK1Gap(read, info(0))).toBeUndefined();
  });
});

describe("Form 8582 copies: one for each Part IX activity", () => {
  const rental = (value: Partial<RentalFactValue>): RentalFactValue => ({
    propertyType: "single_family",
    fairRentalDays: 365,
    personalUseDays: 0,
    activeParticipation: false,
    allInvestmentAtRisk: true,
    qualifiedBusiness: false,
    tradeOrBusiness: false,
    ...value,
  });
  const info = (sold: string[]): ActivitiesInfo => ({
    filingStatus: "single",
    rentalProperties: [
      {
        factKey: "rental.property.b",
        column: "b",
        passive: true,
        value: rental({
          rentsReceived: 14000,
          expenses: { taxes: 23000 },
          priorYearUnallowedLoss: 3000,
        }),
      },
      {
        factKey: "rental.property.c",
        column: "c",
        passive: true,
        value: rental({
          rentsReceived: 12000,
          expenses: { taxes: 10000 },
          priorYearUnallowedLoss: 1500,
        }),
      },
    ],
    form4797Activities: {
      amounts: sold.map((key) => ({ key, ordinary: 0, total: -1500 })),
      section1231: sold.map((key) => ({ key, amount: -1500 })),
      waiting: false,
    },
  });

  it("two activities with losses on Schedule E and Form 4797: two copies", () => {
    expect(form8582CopyCount(info(["rental.property.b", "rental.property.c"]))).toBe(2);
  });

  it("one such activity, none, or no info: one copy", () => {
    expect(form8582CopyCount(info(["rental.property.b"]))).toBe(1);
    expect(form8582CopyCount(info([]))).toBe(1);
    expect(form8582CopyCount(undefined)).toBe(1);
  });
});
