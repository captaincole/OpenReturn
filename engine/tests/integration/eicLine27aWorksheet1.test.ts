/*
 * Form 1040 line 27a through the product path, for Pub. 596 Worksheet 1 with
 * Form 4797 (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b03;
 * irs-pub-596-2025::sec::capital-gain-net-income::b01) and Form 4835
 * (::passive-activities::b01: Schedule E line 40).
 */

import { describe, expect, it } from "vitest";
import {
  NO_BUSINESS,
  RENTAL_KEYS,
  SECTION_1231_KEYS,
  makeBusinessPropertySaleFactKey,
  makeFarmRentalFactKey,
  type BusinessPropertySaleFactValue,
  type FarmRentalFactValue,
} from "../../src/facts/index.js";
import { worksheetCredit } from "../../src/federal/schedule-eic/credit.js";
import { settle } from "./eicHarness.js";

describe("Form 1040 line 27a with a Form 4797 section 1231 gain", () => {
  // A lot held since 2015, sold for $25,000 with a $10,000 basis: line 7 $15,000.
  const lot: BusinessPropertySaleFactValue = {
    description: "Vacant lot",
    kind: "land",
    dateAcquired: "2015-03-01",
    dateSold: "2025-06-01",
    grossSalesPrice: 25_000,
    costOrOtherBasis: 10_000,
    businessId: NO_BUSINESS,
  };

  it("takes the gain off line 7a (Worksheet 1 line 6) and credits", () => {
    const { outcome } = settle({
      status: "single",
      dependent: "nephew",
      wages: 15_000,
      extra: {
        [makeBusinessPropertySaleFactKey("lot")]: lot,
        [SECTION_1231_KEYS.nonrecapturedLosses]: 0,
      },
    });
    // AGI $30,000: the smaller of the two table amounts.
    expect(outcome).toEqual({ kind: "credit", amount: worksheetCredit(15_000, 30_000, 1, false) });
    expect(worksheetCredit(15_000, 30_000, 1, false)).toBe(3_261);
  });
});

describe("Form 1040 line 27a with a Form 4835 farm rental (Schedule E line 40)", () => {
  // A crop-share landowner who does not materially participate: $15,000 of net income.
  const farm: FarmRentalFactValue = {
    farmName: "North section",
    activelyParticipated: true,
    productionIncome: 15_000,
    allInvestmentAtRisk: true,
    priorYearUnallowedLoss: 0,
  };

  it("counts the passive farm rental's income and stops over $11,950", () => {
    const { outcome, askedEic } = settle({
      status: "single",
      dependent: "nephew",
      wages: 15_000,
      extra: { [makeFarmRentalFactKey("north")]: farm },
    });
    expect(askedEic).toContain(RENTAL_KEYS.realEstateProfessional);
    expect(outcome).toEqual({ kind: "none", checkLine27c: false });
  });
});
