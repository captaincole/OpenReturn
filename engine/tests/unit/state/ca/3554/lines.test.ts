/*
 * FTB 3554's arithmetic: the booklet's four examples
 * (ca-3554-booklet-2025::sec::example-1 to ::example-4-qualified-seal-taxpayer),
 * then limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import type {
  CaNewEmploymentEmployee,
  CaNewEmploymentHeadCount,
} from "../../../../../src/facts/index.js";
import { fourPlaces } from "../../../../../src/state/ca/3554/bindings.js";
import {
  countsIn2025,
  headCountLines,
  hourlyWageOf,
  isSealBusiness,
  ownCreditLines,
} from "../../../../../src/state/ca/3554/creditLines.js";
import type { NewEmploymentBusiness } from "../../../../../src/state/ca/3554/filingInfo.js";
import {
  applicablePercentage,
  carryoverToFutureYears,
  netIncrease,
  passThroughTotal,
  QUALIFIED_WAGE_FLOOR,
  qualifiedWagePerHour,
  totalAvailable,
} from "../../../../../src/state/ca/3554/lines.js";

const fullYearOnly = (count: number): CaNewEmploymentHeadCount => ({
  fullYearEmployees: count,
  partYearHourlyHours: [],
  partYearSalariedWeeks: [],
});

/* Example 1's two qualified employees (::example-1::b01). */
const JAMES: CaNewEmploymentEmployee = {
  name: "James Smith",
  hireDate: "2025-01-01",
  wagePeriods: [
    { hourlyWage: 25.75, hours: 1000 },
    { hourlyWage: 26.75, hours: 1000 },
  ],
};
const JANE: CaNewEmploymentEmployee = {
  name: "Jane Jones",
  hireDate: "2025-07-01",
  wagePeriods: [{ hourlyWage: 26.75, hours: 1000 }],
};

const abc = (currentEquivalents: number): NewEmploymentBusiness => ({
  owner: "taxpayer",
  tentativeCreditReservationForAll: true,
  sealIndustry: false,
  principalBusinessActivityCode: "332700",
  throughDisregardedSmllc: false,
  baseYear: "2024",
  firstCommencedInCaliforniaThisYear: false,
  baseYearHeadCount: fullYearOnly(100),
  currentYearHeadCount: fullYearOnly(currentEquivalents),
  qualifiedEmployees: [JAMES, JANE],
});

describe("FTB 3554 booklet examples", () => {
  it("Example 1: a net increase of 8 over 2 employees gives the whole $1,750 (::example-1::b02, ::b04)", () => {
    const lines = ownCreditLines(abc(108));
    expect(lines.worksheet.map((row) => row.credit)).toEqual([350, 700, 700]);
    expect(lines.line8).toBe(100);
    expect(lines.line16).toBe(108);
    expect(lines.line17).toBe(8);
    expect(lines.line18).toBe(2);
    expect(lines.line19).toBe(1);
    expect(lines.line20).toBe(1750);
    expect(lines.line21).toBe(1750);
  });

  it("Example 2: a net increase of 1 over 2 employees gives 50%, $875 (::example-2::b02)", () => {
    const lines = ownCreditLines(abc(101));
    expect(lines.line17).toBe(1);
    expect(lines.line19).toBe(0.5);
    expect(lines.line20).toBe(1750);
    expect(lines.line21).toBe(875);
  });

  it("Example 3: 98 against 100 is no net increase and no credit (::example-3::b01)", () => {
    const lines = ownCreditLines(abc(98));
    expect(lines.line17).toBe(0);
    expect(lines.stop).toBe("no_net_increase");
    expect(lines.line18).toBeUndefined();
    expect(lines.line21).toBeUndefined();
    expect(lines.generated).toBe(0);
  });

  it("Example 4: a SEAL business that first commenced in 2025 gets $1,400 (::example-4-qualified-seal-taxpayer::b02, ::b04)", () => {
    const xyz: NewEmploymentBusiness = {
      ...abc(5),
      sealIndustry: true,
      principalBusinessActivityCode: "334413",
      firstCommencedInCaliforniaThisYear: true,
      baseYearHeadCount: undefined,
      qualifiedEmployees: [
        {
          name: "Jeff Smith",
          hireDate: "2025-01-01",
          wagePeriods: [
            { hourlyWage: 17.5, hours: 1000 },
            { hourlyWage: 18.5, hours: 1000 },
          ],
        },
        {
          name: "Mary Jones",
          hireDate: "2025-07-01",
          wagePeriods: [{ hourlyWage: 17.5, hours: 1000 }],
        },
      ],
    };
    const lines = ownCreditLines(xyz);
    expect(lines.lineB).toBe("yes");
    expect(lines.base).toBeUndefined();
    expect(lines.line8).toBe(0);
    expect(lines.line17).toBe(5);
    expect(lines.worksheet.map((row) => row.credit)).toEqual([350, 700, 350]);
    expect(lines.line19).toBe(1);
    expect(lines.line20).toBe(1400);
    expect(lines.line21).toBe(1400);
  });
});

describe("FTB 3554 limits", () => {
  it("the applicable percentage never exceeds 1.0000 and has four places", () => {
    expect(applicablePercentage(8, 2)).toBe(1);
    expect(applicablePercentage(2.0231, 3)).toBe(0.6744);
    expect(applicablePercentage(1, 3)).toBe(0.3333);
  });

  it("the net increase is never below 0", () => {
    expect(netIncrease(98, 100)).toBe(0);
    expect(netIncrease(14.2, 12.1769)).toBe(2.0231);
  });

  it("a wage above 350% of the minimum wage counts only up to $57.75", () => {
    expect(qualifiedWagePerHour(60, QUALIFIED_WAGE_FLOOR)).toBe(33);
    expect(qualifiedWagePerHour(57.75, QUALIFIED_WAGE_FLOOR)).toBe(33);
  });

  it("a wage at the floor has no qualified wages; below it, never negative", () => {
    expect(qualifiedWagePerHour(24.75, QUALIFIED_WAGE_FLOOR)).toBe(0);
    expect(qualifiedWagePerHour(20, QUALIFIED_WAGE_FLOOR)).toBe(0);
  });

  it("a part-year hourly employee counts at most 2,000 hours", () => {
    const lines = headCountLines({
      fullYearEmployees: 10,
      partYearHourlyHours: [1200, 2100],
      partYearSalariedWeeks: [30],
    });
    expect(lines.hours).toBe(3200);
    expect(lines.hourlyEquivalents).toBe(1.6);
    expect(lines.salariedEquivalents).toBe(0.5769);
    expect(lines.fullTimeEquivalents).toBe(12.1769);
  });

  it("a salaried employee's hourly wage is the annual salary over 2,000 hours", () => {
    expect(hourlyWageOf({ annualSalary: 70000, hours: 1040 })).toBe(35);
  });

  it("hires before 2020 and 2025 hires with a starting wage below the floor do not count", () => {
    const hire = (hireDate: string, hourlyWage: number) => ({
      name: "x",
      hireDate,
      wagePeriods: [{ hourlyWage, hours: 100 }],
    });
    expect(countsIn2025(hire("2019-12-31", 30), QUALIFIED_WAGE_FLOOR)).toBe(false);
    expect(countsIn2025(hire("2020-01-01", 30), QUALIFIED_WAGE_FLOOR)).toBe(true);
    expect(countsIn2025(hire("2025-02-01", 24.5), QUALIFIED_WAGE_FLOOR)).toBe(false);
    expect(countsIn2025(hire("2025-02-01", 24.75), QUALIFIED_WAGE_FLOOR)).toBe(true);
    // An earlier hire's starting wage met an earlier year's floor; only 2025 hires are tested.
    expect(countsIn2025(hire("2023-02-01", 22), QUALIFIED_WAGE_FLOOR)).toBe(true);
  });

  it("line B is Yes only with a SEAL code", () => {
    expect(
      isSealBusiness({ ...abc(108), sealIndustry: true, principalBusinessActivityCode: "336111" }),
    ).toBe(false);
    expect(
      isSealBusiness({ ...abc(108), sealIndustry: true, principalBusinessActivityCode: "336411" }),
    ).toBe(true);
    expect(
      isSealBusiness({ ...abc(108), sealIndustry: true, principalBusinessActivityCode: "335910" }),
    ).toBe(true);
    expect(
      isSealBusiness({ ...abc(108), sealIndustry: false, principalBusinessActivityCode: "335910" }),
    ).toBe(false);
  });

  it("no TCR for every employee stops at item A", () => {
    const lines = ownCreditLines({ ...abc(108), tentativeCreditReservationForAll: false });
    expect(lines.lineA).toBe("no");
    expect(lines.lineB).toBeUndefined();
    expect(lines.generated).toBe(0);
  });

  it("an excluded retail business stops unless it is a small business", () => {
    const retail = { ...abc(108), principalBusinessActivityCode: "445110" };
    expect(ownCreditLines({ ...retail, priorYearGrossReceipts: 2_000_000 }).stop).toBe(
      "excluded_business",
    );
    expect(ownCreditLines({ ...retail, priorYearGrossReceipts: 1_999_999 }).line21).toBe(1750);
  });

  it("PBA chart roll-up codes 561300, 711100 and 713200 evaluate naicsCode or emit a gap at >= $2M (3554-F2)", () => {
    for (const [rollup, excludedNaics, allowedNaics] of [
      ["561300", "561320", "561311"],
      ["711100", "711110", "711130"],
      ["713200", "713210", "713290"],
    ] as const) {
      const baseRollup = { ...abc(108), principalBusinessActivityCode: rollup };
      // Without naicsCode and >= $2M gross receipts: named unsupported gap.
      const unresolved = ownCreditLines({ ...baseRollup, priorYearGrossReceipts: 5_000_000 });
      expect(unresolved.gap).toMatchObject({ unsupported: true });
      expect(unresolved.line21).toBeUndefined();
      expect(unresolved.generated).toBe(0);

      // Without naicsCode and < $2M gross receipts: small business qualifies with no gap.
      const small = ownCreditLines({ ...baseRollup, priorYearGrossReceipts: 1_999_999 });
      expect(small.gap).toBeUndefined();
      expect(small.line21).toBe(1750);

      // With excluded naicsCode and >= $2M: stopped as excluded_business (not a gap).
      const excluded = ownCreditLines({
        ...baseRollup,
        naicsCode: excludedNaics,
        priorYearGrossReceipts: 5_000_000,
      });
      expect(excluded.gap).toBeUndefined();
      expect(excluded.stop).toBe("excluded_business");
      expect(excluded.generated).toBe(0);

      // With excluded naicsCode and < $2M: small business qualifies.
      const smallExcluded = ownCreditLines({
        ...baseRollup,
        naicsCode: excludedNaics,
        priorYearGrossReceipts: 1_999_999,
      });
      expect(smallExcluded.line21).toBe(1750);

      // With non-excluded naicsCode and >= $2M: qualifies.
      const allowed = ownCreditLines({
        ...baseRollup,
        naicsCode: allowedNaics,
        priorYearGrossReceipts: 5_000_000,
      });
      expect(allowed.gap).toBeUndefined();
      expect(allowed.line21).toBe(1750);
    }
  });

  it("a sexually oriented business never qualifies, even as a small business (3554-F3)", () => {
    const nonExcluded = ownCreditLines({
      ...abc(108),
      principalBusinessActivityCode: "713990",
      sexuallyOrientedBusiness: true,
    });
    expect(nonExcluded.stop).toBe("excluded_business");
    expect(nonExcluded.line21).toBeUndefined();
    expect(nonExcluded.generated).toBe(0);

    const smallBar = ownCreditLines({
      ...abc(108),
      principalBusinessActivityCode: "722410",
      priorYearGrossReceipts: 1_200_000,
      sexuallyOrientedBusiness: true,
    });
    expect(smallBar.stop).toBe("excluded_business");
    expect(smallBar.line21).toBeUndefined();
    expect(smallBar.generated).toBe(0);
  });

  it("a non-small, non-SEAL business relocating without comparable written offers is disallowed (3554-F4)", () => {
    const nonSmall = ownCreditLines({
      ...abc(108),
      priorYearGrossReceipts: 3_000_000,
      relocatedToDgaWithoutComparableOffers: true,
    });
    expect(nonSmall.stop).toBe("relocated_without_offers");
    expect(nonSmall.line21).toBeUndefined();
    expect(nonSmall.generated).toBe(0);

    // Small business (< $2M) is exempt under R&TC 17053.73(a)(4)(C).
    const small = ownCreditLines({
      ...abc(108),
      priorYearGrossReceipts: 1_999_999,
      relocatedToDgaWithoutComparableOffers: true,
    });
    expect(small.stop).toBeUndefined();
    expect(small.line21).toBe(1750);

    // SEAL business is exempt regardless of gross receipts.
    const seal = ownCreditLines({
      ...abc(5),
      sealIndustry: true,
      principalBusinessActivityCode: "334413",
      firstCommencedInCaliforniaThisYear: true,
      baseYearHeadCount: undefined,
      priorYearGrossReceipts: 5_000_000,
      relocatedToDgaWithoutComparableOffers: true,
    });
    expect(seal.stop).toBeUndefined();
    expect(seal.line21).toBeGreaterThan(0);
  });

  it("with no employee whose wages count, line 18 is 0 and the form stops", () => {
    const lines = ownCreditLines({ ...abc(108), qualifiedEmployees: [] });
    expect(lines.line18).toBe(0);
    expect(lines.line19).toBeUndefined();
    expect(lines.stop).toBe("no_qualified_employee");
  });

  it("line 24 is the sum of its parts and line 26 never falls below 0", () => {
    expect(totalAvailable(6057, 812, 1500)).toBe(8369);
    expect(totalAvailable(undefined, undefined, 1500)).toBe(1500);
    expect(carryoverToFutureYears(8369, 5881, 0, 0)).toBe(2488);
    expect(carryoverToFutureYears(100, 150, 0, 0)).toBe(0);
  });

  it("K-1 credits keep their cents while adding", () => {
    expect(passThroughTotal([400.4, 400.4])).toBe(801);
  });

  it("the four-place lines print four decimals", () => {
    expect(fourPlaces(1.6)).toBe("1.6000");
    expect(fourPlaces(0.5769)).toBe("0.5769");
    expect(fourPlaces(12.1769)).toBe("12.1769");
    expect(fourPlaces(1)).toBe("1.0000");
    expect(fourPlaces(0)).toBe("0.0000");
  });
});
