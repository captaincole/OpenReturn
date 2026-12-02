/*
 * Source: 2025 Form 4684 Section C (lines 40–51, the form's text; Rev. Proc.
 * 2009-20 section 5.02: the qualified investment times 95% or 75%, less the
 * actual and the potential insurance/SIPC recovery) and Section D Part I
 * (irs-4684-inst-2025::sec::part-i-election-statement::b01). The instructions
 * publish no numeric example for either section: the amounts are made up.
 */

import { describe, expect, it } from "vitest";
import type { PonziTheftFactValue } from "../../../../src/facts/index.js";
import { recoveryFactorBoxes, sectionCLines } from "../../../../src/federal/4684/sectionC.js";
import {
  NOT_DECLARED_GAP,
  electionMissingDates,
  sectionDLines,
  type ElectingEvent,
} from "../../../../src/federal/4684/sectionD.js";

const scheme = (overrides: Partial<PonziTheftFactValue>): PonziTheftFactValue => ({
  arrangement: { name: "Meridian Yield Partners LLC" },
  initialInvestment: 50000,
  subsequentInvestments: 20000,
  incomeReportedPriorYears: 8000,
  withdrawals: 13000,
  pursuesThirdPartyRecovery: false,
  actualRecovery: 5000,
  potentialInsuranceRecovery: 0,
  heldMoreThanOneYear: true,
  ...overrides,
});

describe("Section C", () => {
  it("figures anaiya's deduction with 95%: $56,750", () => {
    expect(sectionCLines(scheme({}))).toEqual({
      line40: 50000,
      line41: 20000,
      line42: 8000,
      line43: 78000,
      line44: 13000,
      line45: 65000,
      line46: 0.95,
      line47: 61750,
      line48: 5000,
      line49: 0,
      line50: 5000,
      line51: 56750,
    });
    expect(recoveryFactorBoxes(0.95)).toEqual({ whole: "0", decimal: "95" });
  });

  it("uses 75% with a third-party recovery pursued, and subtracts the SIPC claim", () => {
    const lines = sectionCLines(
      scheme({ pursuesThirdPartyRecovery: true, potentialInsuranceRecovery: 10000 }),
    );
    expect(lines).toMatchObject({ line46: 0.75, line47: 48750, line50: 15000, line51: 33750 });
    expect(recoveryFactorBoxes(lines.line46)).toEqual({ whole: "0", decimal: "75" });
  });

  it("rounds line 47 to the dollar", () => {
    expect(
      sectionCLines(
        scheme({
          initialInvestment: 10001,
          subsequentInvestments: 0,
          incomeReportedPriorYears: 0,
          withdrawals: 0,
        }),
      ).line47,
    ).toBe(9501);
  });

  it("enters no less than 0 on line 45 and line 51", () => {
    expect(sectionCLines(scheme({ withdrawals: 90000 }))).toMatchObject({
      line45: 0,
      line47: 0,
      line51: 0,
    });
    expect(sectionCLines(scheme({ actualRecovery: 70000 })).line51).toBe(0);
  });
});

const elected = (overrides: Partial<ElectingEvent>): ElectingEvent => ({
  factKey: "casualty.tornado",
  description: "Tornado",
  date: "01/24/2026",
  federallyDeclaredDisaster: true,
  femaDeclarationNumber: "DR-9940",
  election: { damagedPropertyAddress: "88 Palmetto Lane, Tampa, Hillsborough County, FL 33606" },
  ...overrides,
});

describe("Section D, Part I", () => {
  it("names the disaster with its FEMA number, its date and the property's address", () => {
    expect(sectionDLines([elected({})])).toEqual({
      line52: ["Tornado (DR-9940)", undefined],
      line53: ["01/24/2026", undefined],
      line54: ["88 Palmetto Lane, Tampa, Hillsborough County, FL 33606", undefined],
    });
  });

  it("puts a second election on each line's second line", () => {
    const second = elected({
      factKey: "casualty.flood",
      description: "Flood",
      femaDeclarationNumber: undefined,
      date: "02/02/2026",
      election: { damagedPropertyAddress: "1 Bay St" },
    });
    expect(sectionDLines([elected({}), second])).toMatchObject({
      line52: ["Tornado (DR-9940)", "Flood"],
      line53: ["01/24/2026", "02/02/2026"],
      line54: [expect.any(String), "1 Bay St"],
    });
  });

  it("is blank with no election, waits for a missing date and is a gap for an undeclared event", () => {
    expect(sectionDLines([])).toBeUndefined();
    expect(sectionDLines([elected({ date: undefined })])).toBeUndefined();
    expect(electionMissingDates([elected({ date: undefined })])).toEqual(["casualty.tornado"]);
    expect(sectionDLines([elected({ federallyDeclaredDisaster: false })])).toBe(NOT_DECLARED_GAP);
  });
});
