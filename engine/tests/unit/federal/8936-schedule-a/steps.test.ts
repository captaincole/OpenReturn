/*
 * Schedule A (Form 8936): the walk of one vehicle's questions and the
 * arithmetic of each part. The published examples of the 2025 instructions
 * come first, then each branch and edge, then the limits.
 */

import { describe, expect, it } from "vitest";
import type { CleanVehicleFactValue } from "../../../../src/facts/index.js";
import {
  COMMERCIAL_MAXIMUM,
  COMMERCIAL_MAXIMUM_HEAVY,
  PREVIOUSLY_OWNED_MAXIMUM,
  businessUsePercent,
  commercialLines,
  newVehicleLines,
  previouslyOwnedLines,
  type MagiAnswers,
} from "../../../../src/federal/8936-schedule-a/lines.js";
import { scheduleA, walkScheduleA } from "../../../../src/federal/8936-schedule-a/steps.js";

const NEW: CleanVehicleFactValue = {
  modelYear: 2025,
  make: "Test",
  model: "Sedan",
  vin: "TESTVIN0000000001",
  placedInServiceDate: "2025-04-01",
  acquiredDate: "2025-03-28",
  kind: "new",
  resoldWithin30Days: false,
  acquiredForUse: true,
  tentativeCredit: 7500,
  businessUsePercent: 0,
};

const USED: CleanVehicleFactValue = {
  ...NEW,
  modelYear: 2020,
  kind: "previously_owned",
  tentativeCredit: undefined,
  businessUsePercent: undefined,
  salesPrice: 12000,
  claimedUsedCreditInPrior3Years: false,
};

const VAN: CleanVehicleFactValue = {
  ...NEW,
  kind: "commercial",
  tentativeCredit: undefined,
  businessUsePercent: undefined,
  resoldWithin30Days: undefined,
  depreciable: true,
  poweredByGasOrDiesel: false,
  grossVehicleWeightRating: 9000,
  basis: 50000,
  incrementalCost: 7500,
};

const UNDER: MagiAnswers = { status2025: "single", line2: 60000 };
const OVER_THEN_UNDER: MagiAnswers = {
  status2025: "single",
  line2: 160000,
  line4: 70000,
  status2024: "single",
};
const OVER_BOTH: MagiAnswers = {
  status2025: "single",
  line2: 160000,
  line4: 155000,
  status2024: "single",
};

describe("published examples (Instructions for Form 8936, 2025)", () => {
  /* irs-8936-inst-2025::sec::line-10::b02: "if you converted a vehicle to 50% business use for the last 6 months of the year, you would enter 25% on line 10". */
  it("line-10::b02: 50% for the last 6 months prints 25% on line 10, and line 11 multiplies it", () => {
    expect(businessUsePercent(50, 6)).toBe(25);
    const walk = walkScheduleA({ ...NEW, businessUsePercent: 50, businessUseMonths: 6 }, UNDER);
    expect(walk.outcome).toEqual({
      kind: "new",
      line9: 7500,
      line10: 25,
      line11: 1875,
      line12: 5625,
    });
  });

  /*
   * irs-8936-inst-2025::sec::lines-1a-and-3a::b02–b03: an MFS spouse with a
   * modified AGI of $200,000 (over $150,000) and $140,000 single the year
   * before "meets the modified AGI requirement to claim the credit".
   */
  it("lines-1a-and-3a::b03: line 8c Yes, line 8d No, and the credit stands", () => {
    const magi: MagiAnswers = {
      status2025: "married_filing_separately",
      line2: 200000,
      line4: 140000,
      status2024: "single",
    };
    const walk = walkScheduleA(NEW, magi);
    expect(walk.answers).toMatchObject({ "8c": true, "8d": false, "8e": true });
    expect(walk.outcome).toMatchObject({ kind: "new", line12: 7500 });
  });
});

describe("Part I: lines 5–7", () => {
  it("a new vehicle answers line 5 Yes and skips lines 6 and 7", () => {
    expect(walkScheduleA(NEW, UNDER).answers).toMatchObject({ "5": true });
    expect(walkScheduleA(NEW, UNDER).answers["6"]).toBeUndefined();
  });

  it("a previously owned vehicle: 5 No, 6 Yes; a commercial vehicle: 5 No, 6 No, 7 Yes", () => {
    expect(walkScheduleA(USED, UNDER, false).answers).toMatchObject({ "5": false, "6": true });
    expect(walkScheduleA(VAN, {}).answers).toMatchObject({ "5": false, "6": false, "7": true });
  });

  it("acquired September 30, 2025 qualifies; October 1 is 'No' on lines 5, 6 and 7", () => {
    expect(walkScheduleA({ ...NEW, acquiredDate: "2025-09-30" }, UNDER).answers["5"]).toBe(true);
    const late = walkScheduleA({ ...NEW, acquiredDate: "2025-10-01" }, UNDER);
    expect(late.answers).toEqual({ "5": false, "6": false, "7": false });
    expect(late.outcome.kind).toBe("none");
  });

  it("a contract and payment by September 30 with delivery in October qualifies (what-s-new::b01)", () => {
    const vehicle = { ...VAN, acquiredDate: "2025-09-26", placedInServiceDate: "2025-10-20" };
    expect(walkScheduleA(vehicle, {}).outcome).toMatchObject({ kind: "commercial" });
  });

  it("lines 6 and 7 say 'acquired after 2022'; line 5 does not", () => {
    const early = { acquiredDate: "2022-12-31" };
    expect(walkScheduleA({ ...USED, ...early }, UNDER, false).answers["6"]).toBe(false);
    expect(walkScheduleA({ ...VAN, ...early }, {}).answers["7"]).toBe(false);
    expect(walkScheduleA({ ...NEW, ...early }, UNDER).answers["5"]).toBe(true);
    expect(walkScheduleA({ ...USED, acquiredDate: "2023-01-01" }, UNDER, false).answers["6"]).toBe(
      true,
    );
  });

  it("8936-F7 / 8936-schedule-a-F1: previously owned model year must be at least 2 years before acquisition year", () => {
    // 2024 model year acquired in 2025 -> fails IRC § 25E(c)(1)(A); line 6 is No.
    const tooNew = walkScheduleA(
      { ...USED, modelYear: 2024, acquiredDate: "2025-05-01" },
      UNDER,
      false,
    );
    expect(tooNew.answers).toEqual({ "5": false, "6": false, "7": false });
    expect(tooNew.outcome.kind).toBe("none");

    // With a dealer transfer, an ineligible model year returns a gap (OUT_OF_RANGE_TRANSFER_GAP).
    const tooNewTransfer = walkScheduleA(
      { ...USED, modelYear: 2024, acquiredDate: "2025-05-01", creditTransferredToDealer: 4000 },
      UNDER,
      false,
    );
    expect(tooNewTransfer.answers).toEqual({ "5": false, "6": false, "7": false });
    expect(tooNewTransfer.outcome.kind).toBe("gap");

    // 2023 model year acquired in 2025 -> passes (2023 <= 2025 - 2).
    const boundary = walkScheduleA(
      { ...USED, modelYear: 2023, acquiredDate: "2025-05-01" },
      UNDER,
      false,
    );
    expect(boundary.answers["6"]).toBe(true);
    expect(boundary.outcome.kind).toBe("previously_owned");
  });

  it("8936-schedule-a-F4: blank or whitespace VIN disallows credit (or gap when transferred)", () => {
    for (const vin of ["", "   "]) {
      expect(walkScheduleA({ ...NEW, vin }, UNDER).outcome.kind).toBe("none");
      expect(walkScheduleA({ ...USED, vin }, UNDER, false).outcome.kind).toBe("none");
      expect(walkScheduleA({ ...VAN, vin }, {}).outcome.kind).toBe("none");
      expect(
        walkScheduleA({ ...NEW, vin, creditTransferredToDealer: 7500 }, UNDER).outcome.kind,
      ).toBe("gap");
      expect(
        walkScheduleA({ ...USED, vin, creditTransferredToDealer: 4000 }, UNDER, false).outcome.kind,
      ).toBe("gap");
    }
  });
});

describe("Parts II and III: a new clean vehicle", () => {
  it("line 8a Yes stops the schedule; with a transfer, line 4b and Schedule 2 line 1b", () => {
    const vehicle = { ...NEW, resoldWithin30Days: true, creditTransferredToDealer: 7500 };
    const walk = walkScheduleA(vehicle, UNDER);
    expect(walk.answers).toEqual({ "5": true, "8a": true });
    expect(walk.outcome).toEqual({ kind: "repay", schedule2Line: "1b", amount: 7500 });
  });

  it("line 8b is Yes: the engine files individual returns", () => {
    expect(walkScheduleA(NEW, UNDER).answers["8b"]).toBe(true);
  });

  it("line 8c No skips line 8d", () => {
    const walk = walkScheduleA(NEW, UNDER);
    expect(walk.answers).toMatchObject({ "8c": false, "8e": true });
    expect(walk.answers["8d"]).toBeUndefined();
  });

  it("line 8c No with a transferred credit stops at 8c: no credit, nothing to repay", () => {
    const walk = walkScheduleA({ ...NEW, creditTransferredToDealer: 7500 }, UNDER);
    expect(walk.answers["8e"]).toBeUndefined();
    expect(walk.outcome.kind).toBe("none");
  });

  it("8936-schedule-a-F2: transferred new clean vehicle with >= 50% effective business use is a gap", () => {
    expect(
      walkScheduleA({ ...NEW, creditTransferredToDealer: 7500, businessUsePercent: 60 }, UNDER)
        .outcome.kind,
    ).toBe("gap");
    expect(
      walkScheduleA(
        { ...NEW, creditTransferredToDealer: 7500, businessUsePercent: 50 },
        OVER_THEN_UNDER,
      ).outcome.kind,
    ).toBe("gap");
    // 100% for 6 months = 50% effective business use -> gap; 60% for 6 months = 30% -> eligible transfer.
    expect(
      walkScheduleA(
        { ...NEW, creditTransferredToDealer: 7500, businessUsePercent: 100, businessUseMonths: 6 },
        UNDER,
      ).outcome.kind,
    ).toBe("gap");
    expect(
      walkScheduleA(
        { ...NEW, creditTransferredToDealer: 7500, businessUsePercent: 60, businessUseMonths: 6 },
        UNDER,
      ).outcome.kind,
    ).toBe("none");
  });

  it("line 8d Yes stops; with a transfer it repays", () => {
    expect(walkScheduleA(NEW, OVER_BOTH).answers).toMatchObject({ "8c": true, "8d": true });
    expect(walkScheduleA(NEW, OVER_BOTH).outcome.kind).toBe("none");
    const repaid = walkScheduleA({ ...NEW, creditTransferredToDealer: 6000 }, OVER_BOTH);
    expect(repaid.outcome).toEqual({ kind: "repay", schedule2Line: "1b", amount: 6000 });
  });

  it("line 8e No stops before line 9", () => {
    const walk = walkScheduleA({ ...NEW, acquiredForUse: false }, UNDER);
    expect(walk.answers["8e"]).toBe(false);
    expect(walk.outcome.kind).toBe("none");
  });

  it("waits on Form 8936 line 2, then on lines 3–5", () => {
    expect(walkScheduleA(NEW, {}).outcome).toEqual({ kind: "waits", on: "line2" });
    const waiting = walkScheduleA(NEW, { status2025: "single", line2: 160000 });
    expect(waiting.answers["8c"]).toBe(true);
    expect(waiting.outcome).toEqual({ kind: "waits", on: "line4" });
  });

  it("40% business use: line 11 is 3,000 and line 12 is 4,500", () => {
    expect(walkScheduleA({ ...NEW, businessUsePercent: 40 }, OVER_THEN_UNDER).outcome).toEqual({
      kind: "new",
      line9: 7500,
      line10: 40,
      line11: 3000,
      line12: 4500,
    });
  });

  it("100% business use stops at line 11: line 12 blank", () => {
    expect(newVehicleLines(7500, 100)).toMatchObject({ line11: 7500, line12: undefined });
  });
});

describe("Part IV: a previously owned clean vehicle", () => {
  it("every question answered on the way to line 14", () => {
    const walk = walkScheduleA(USED, OVER_THEN_UNDER, false);
    expect(walk.answers).toEqual({
      "5": false,
      "6": true,
      "13a": false,
      "13b": true,
      "13c": false,
      "13d": false,
      "13e": false,
      "13f": true,
      "13g": false,
    });
    expect(walk.outcome).toMatchObject({ line14: 12000, line15: 3600, line17: 3600 });
  });

  it("line 13b No skips line 13c", () => {
    const walk = walkScheduleA(USED, UNDER, false);
    expect(walk.answers["13b"]).toBe(false);
    expect(walk.answers["13c"]).toBeUndefined();
  });

  it("line 13c Yes with a transfer repays on Schedule 2 line 1c", () => {
    const walk = walkScheduleA({ ...USED, creditTransferredToDealer: 3600 }, OVER_BOTH);
    expect(walk.answers["13c"]).toBe(true);
    expect(walk.outcome).toEqual({ kind: "repay", schedule2Line: "1c", amount: 3600 });
  });

  it("lines 13d, 13e, 13f and 13g each stop at 'Yes. Stop here' (or 'No' for 13f)", () => {
    const stops: Array<[Partial<CleanVehicleFactValue>, boolean, string, boolean]> = [
      [{ claimedUsedCreditInPrior3Years: true }, false, "13d", true],
      [{ salesPrice: 25000.01 }, false, "13e", true],
      [{ acquiredForUse: false }, false, "13f", false],
      [{}, true, "13g", true],
    ];
    for (const [change, dependent, line, answer] of stops) {
      const walk = walkScheduleA({ ...USED, ...change }, UNDER, dependent);
      expect(walk.answers[line as "13d"]).toBe(answer);
      expect(walk.outcome.kind).toBe("none");
    }
  });

  it("a sales price of exactly $25,000 answers line 13e No", () => {
    const walk = walkScheduleA({ ...USED, salesPrice: 25000 }, UNDER, false);
    expect(walk.answers["13e"]).toBe(false);
    expect(walk.outcome).toMatchObject({ line15: 7500, line17: PREVIOUSLY_OWNED_MAXIMUM });
  });

  it("line 13g waits for the dependent answer", () => {
    expect(walkScheduleA(USED, UNDER).outcome).toEqual({ kind: "waits", on: "dependent" });
  });
});

describe("Part V: a qualified commercial clean vehicle", () => {
  it("lines 18b, 18c and 18d answered; 30% with no engine", () => {
    const walk = walkScheduleA(VAN, {});
    expect(walk.answers).toMatchObject({ "18b": true, "18c": true, "18d": false });
    expect(walk.outcome).toMatchObject({ line22: 15000, line24: 7500, line26: 7500 });
  });

  it("line 18b No stops before line 18c", () => {
    const walk = walkScheduleA({ ...VAN, depreciable: false }, {});
    expect(walk.answers["18b"]).toBe(false);
    expect(walk.answers["18c"]).toBeUndefined();
  });

  it("line 18d Yes: 15% of line 21", () => {
    const walk = walkScheduleA(
      { ...VAN, poweredByGasOrDiesel: true, section179Deduction: 20000 },
      {},
    );
    expect(walk.answers["18d"]).toBe(true);
    expect(walk.outcome).toMatchObject({
      line20: 20000,
      line21: 30000,
      line22: 4500,
      line26: 4500,
    });
  });

  it("a missing answer is a gap, and a transferred credit is a gap", () => {
    expect(walkScheduleA({ ...VAN, basis: undefined }, {}).outcome.kind).toBe("gap");
    expect(walkScheduleA({ ...VAN, creditTransferredToDealer: 7500 }, {}).outcome.kind).toBe("gap");
  });

  it("8936-schedule-a-F6: commercial line 21 floors at zero when section 179 exceeds basis", () => {
    const lines = commercialLines({
      basis: 30000,
      section179Deduction: 40000,
      poweredByGasOrDiesel: false,
      incrementalCost: 7500,
      grossVehicleWeightRating: 9000,
    });
    expect(lines).toMatchObject({
      kind: "commercial",
      line19: 30000,
      line20: 40000,
      line21: 0,
      line22: 0,
      line24: 0,
      line26: 0,
    });
  });
});

describe("limits that need no source", () => {
  it("line 17 is never more than $4,000 or line 15", () => {
    for (const price of [1, 999, 13333, 13334, 20000, 25000]) {
      const lines = previouslyOwnedLines(price);
      if (lines.kind !== "previously_owned") throw new Error("kind");
      expect(lines.line17).toBe(Math.min(lines.line15, PREVIOUSLY_OWNED_MAXIMUM));
    }
  });

  it("line 26 is never more than line 25, line 24 never more than lines 22 and 23", () => {
    for (const basis of [10000, 25000, 50000, 200000]) {
      for (const weight of [6000, 13999, 14000, 26000]) {
        const lines = commercialLines({
          basis,
          poweredByGasOrDiesel: basis > 30000,
          incrementalCost: 60000,
          grossVehicleWeightRating: weight,
        });
        if (lines.kind !== "commercial") throw new Error("kind");
        expect(lines.line24).toBe(Math.min(lines.line22, lines.line23));
        expect(lines.line26).toBe(Math.min(lines.line24, lines.line25));
        expect(lines.line25).toBe(weight >= 14000 ? COMMERCIAL_MAXIMUM_HEAVY : COMMERCIAL_MAXIMUM);
      }
    }
  });

  it("lines 11 and 12 add up to line 9", () => {
    for (const percent of [0, 1, 33, 40, 99.5, 100]) {
      const lines = newVehicleLines(3750, percent);
      if (lines.kind !== "new") throw new Error("kind");
      expect(lines.line11 + (lines.line12 ?? 0)).toBe(lines.line9);
    }
  });

  it("line 10 keeps at most two decimals: 50% for 7 months is 29.17%", () => {
    expect(businessUsePercent(50, 7)).toBe(29.17);
    expect(newVehicleLines(7500, 29.17)).toMatchObject({ line11: 2188, line12: 5312 });
  });

  it("Form 8936 reads the same outcome the walk prints", () => {
    for (const vehicle of [NEW, USED, VAN]) {
      const walk = walkScheduleA(vehicle, OVER_THEN_UNDER, false);
      expect(scheduleA(vehicle, OVER_THEN_UNDER, false)).toEqual({
        reach: walk.reach,
        outcome: walk.outcome,
      });
    }
  });
});
