/* Source: irs-1040-inst-2025, lines 27a–27c (Steps 1–5); Step 4, question 1 is filers-without-a-qualifying::b01. */

import { describe, expect, it } from "vitest";
import {
  EIC_KEYS,
  RENTAL_KEYS,
  SPOUSE_KEYS,
  makeFarmFactKey,
  makeRentalFactKey,
  type FarmFactValue,
  type RentalFactValue,
} from "../../src/facts/index.js";
import { MARRIED_HOH_GAP, eicTableCredit } from "../../src/federal/schedule-eic/credit.js";
import { ROYALTIES_WITH_RENTS_GAP } from "../../src/federal/schedule-eic/worksheet1.js";
import { DEPENDENT_KEY, settle, type Shape, type Status } from "./eicHarness.js";

const STATUSES: Status[] = [
  "single",
  "head_of_household",
  "married_filing_separately",
  "married_filing_jointly",
];
const SHAPES: Shape[] = STATUSES.flatMap((status) =>
  (["none", "nephew", "parent", "student_unknown"] as const).flatMap((dependent) =>
    [15_000, 80_000].map((wages) => ({ status, dependent, wages })),
  ),
);

describe("Form 1040 line 27a never waits on an answer no one asks", () => {
  it.each(SHAPES)("$status, $dependent, wages $wages", (shape) => {
    const { outcome } = settle(shape);
    expect(outcome.kind).not.toBe("waiting");
  });

  it("asks an open dependent's EIC answer when Schedule 8812 does not", () => {
    const { askedEic } = settle({ status: "single", dependent: "student_unknown", wages: 15_000 });
    expect(askedEic).toContain(DEPENDENT_KEY);
  });

  it("stops MFS with no qualifying child at Step 4, question 1, with nothing asked", () => {
    const shape: Shape = { status: "married_filing_separately", dependent: "none", wages: 15_000 };
    const { outcome, askedEic } = settle(shape);
    expect(outcome).toEqual({ kind: "none", checkLine27c: false });
    expect(askedEic.filter((key) => key.startsWith("eic."))).toEqual([]);
  });

  describe("head of household with no qualifying child (a parent as dependent)", () => {
    const hoh: Shape = {
      status: "head_of_household",
      dependent: "parent",
      wages: 15_000,
      dob: "06/01/1985",
    };

    it("reaches the married-head-of-household gap, asking no EIC answer", () => {
      const { outcome, askedEic } = settle(hoh);
      expect(outcome).toEqual({ kind: "unsupported", reason: MARRIED_HOH_GAP });
      expect(askedEic.filter((key) => key.startsWith("eic."))).toEqual([]);
    });

    it("stops when a fact says the filer has a spouse (lived apart the last 6 months)", () => {
      const married = { ...hoh, extra: { [SPOUSE_KEYS.livedApartLastSixMonths]: true } };
      expect(settle(married).outcome).toEqual({ kind: "none", checkLine27c: false });
    });

    it("stops outside ages 25–64 whether or not the filer is married", () => {
      expect(settle({ ...hoh, dob: "06/01/2003" }).outcome).toEqual({
        kind: "none",
        checkLine27c: false,
      });
    });
  });
});

/*
 * irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b02: with no Schedule
 * SE (line 4c under $400), Worksheet B line 2a takes Schedule F line 34.
 */
describe("Form 1040 line 27a for a small farm (Worksheet B Part 2)", () => {
  const eggFarm: FarmFactValue = {
    activity: "Eggs",
    accountingMethod: "cash",
    materiallyParticipated: true,
    paymentsRequire1099: false,
    productSales: 3_350,
    expenses: { feed: 3_000 },
  };

  it("adds line 34 of $350 to wages of $8,000", () => {
    const { outcome } = settle({
      status: "single",
      dependent: "nephew",
      wages: 8_000,
      extra: { [makeFarmFactKey("eggs")]: eggFarm },
    });
    expect(eicTableCredit(8_350, 1, false)).not.toBe(eicTableCredit(8_000, 1, false));
    expect(outcome).toEqual({ kind: "credit", amount: eicTableCredit(8_350, 1, false) });
  });

  it("takes a farm loss off earned income", () => {
    const { outcome } = settle({
      status: "single",
      dependent: "nephew",
      wages: 8_000,
      extra: {
        [makeFarmFactKey("eggs")]: { ...eggFarm, productSales: 2_000, allInvestmentAtRisk: true },
      },
    });
    expect(outcome).toEqual({ kind: "credit", amount: eicTableCredit(7_000, 1, false) });
  });
});

describe("Form 1040 line 27a for a Schedule E filer (Pub. 596 Worksheet 1)", () => {
  // A passive single-family rental: no real estate professional, actively managed.
  const house = (rentsReceived: number): RentalFactValue => ({
    propertyType: "single_family",
    address: { street: "1 Main St", city: "Town", state: "TX", zip: "75001" },
    fairRentalDays: 365,
    personalUseDays: 0,
    rentsReceived,
    expenses: { repairs: 1_000 },
    activeParticipation: true,
    materiallyParticipated: false,
    allInvestmentAtRisk: true,
    priorYearUnallowedLoss: 0,
  });
  const rentalShape = (rents: number): Shape => ({
    status: "single",
    dependent: "nephew",
    wages: 15_000,
    extra: {
      [makeRentalFactKey("house")]: house(rents),
      [RENTAL_KEYS.paymentsRequire1099]: false,
      [RENTAL_KEYS.realEstateProfessional]: false,
    },
  });

  it("credits a filer whose passive rental income keeps line 14 at $11,950 or less", () => {
    // Line 13: the rental's $8,000; AGI $23,000 is under $23,350, so earned income decides.
    const { outcome, askedEic } = settle(rentalShape(9_000));
    expect(outcome).toEqual({ kind: "credit", amount: eicTableCredit(15_000, 1, false) });
    expect(askedEic).toContain(EIC_KEYS.nonresidentAlien);
  });

  it("stops over $11,950 on line 14, though Step 2's sum is 0", () => {
    expect(settle(rentalShape(13_000)).outcome).toEqual({ kind: "none", checkLine27c: false });
  });

  it("reaches the gap for a property with rents and royalties, asking no EIC answer", () => {
    const shape = rentalShape(9_000);
    const mixed = { ...house(9_000), royaltiesReceived: 500 };
    const { outcome, askedEic } = settle({
      ...shape,
      extra: { ...shape.extra, [makeRentalFactKey("house")]: mixed },
    });
    expect(outcome).toEqual({ kind: "unsupported", reason: ROYALTIES_WITH_RENTS_GAP });
    expect(askedEic.filter((key) => key.startsWith("eic."))).toEqual([]);
  });

  it("leaves a self-rental's nonpassive net income out of line 13 and credits", () => {
    // As a passive rental, $12,000 on line 13 stops the credit; as a self-rental it is "NPA".
    const shape = rentalShape(13_000);
    const selfRental = { ...house(13_000), propertyType: "self_rental" as const };
    const { outcome, askedEic } = settle({
      ...shape,
      extra: { ...shape.extra, [makeRentalFactKey("house")]: selfRental },
    });
    // AGI $27,000 is over $23,350: the smaller of the two table amounts.
    const credit = Math.min(eicTableCredit(15_000, 1, false), eicTableCredit(27_000, 1, false));
    expect(outcome).toEqual({ kind: "credit", amount: credit });
    expect(askedEic).toContain(EIC_KEYS.nonresidentAlien);
  });
});
