/* The depreciation fact's Form 4562 answers: what a well-formed business or rental fact may hold. */

import { describe, expect, it } from "vitest";
import { isActivityDepreciation } from "../../../../src/facts/index.js";

const asset = {
  description: "Car",
  placedInService: "2024-05-01",
  cost: 30000,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  listedProperty: true,
};

describe("isActivityDepreciation with the Form 4562 answers", () => {
  it("accepts the listed property, ADS and Part I answers", () => {
    expect(
      isActivityDepreciation({
        assets: [
          {
            ...asset,
            listedPropertyType: "passenger_automobile",
            priorDepreciation: 6000,
            priorSpecialAllowance: 0,
            vehicleUse: {
              businessMiles: 9000,
              commutingMiles: 0,
              personalMiles: 1000,
              availableOffDuty: true,
              usedByOwnerOrRelated: true,
              anotherVehicleAvailable: false,
            },
          },
          { ...asset, listedProperty: false, ads: "elected", adsRecoveryPeriod: "no_class_life" },
        ],
        section179BusinessIncome: -2500,
        generalAssetAccountElection: true,
        aircraft: { own: true },
      }),
    ).toBe(true);
  });

  it("rejects a malformed answer", () => {
    expect(isActivityDepreciation({ assets: [{ ...asset, ads: "sometimes" }] })).toBe(false);
    expect(isActivityDepreciation({ assets: [{ ...asset, listedPropertyType: "boat" }] })).toBe(
      false,
    );
    expect(isActivityDepreciation({ assets: [{ ...asset, adsRecoveryPeriod: 0 }] })).toBe(false);
    expect(
      isActivityDepreciation({ assets: [{ ...asset, vehicleUse: { businessMiles: 1 } }] }),
    ).toBe(false);
    expect(isActivityDepreciation({ section179LimitSharePercent: 120 })).toBe(false);
    expect(
      isActivityDepreciation({ employerVehicleAnswers: { writtenPolicyNoPersonalUse: true } }),
    ).toBe(false);
  });
});
