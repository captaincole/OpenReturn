/*
 * FTB 3885A line 1 for a rental (law audit 3885a-F4, F5).
 * Source: ca-3885a-inst-2025::sec::line-1::b01; cfr-26-2025::sec::s1.469-1t::e-3-ii-A
 * (a stay of 7 days or less is not a rental activity); cfr-26-2025::sec::s1.469-2::f-6
 * (a self-rental's net income is not passive).
 */

import { describe, expect, it } from "vitest";
import type { RentalFactValue } from "../../../../../src/facts/index.js";
import type { ResolverInputs } from "../../../../../src/resolverInputs.js";
import { SELF_RENTAL_CARRYOVER_GAP } from "../../../../../src/state/ca/3801/californiaRentals.js";
import { rentalLine1 } from "../../../../../src/state/ca/3885a/rentalPassive.js";

const KEY = "rental.property.shop";
const CARRYOVER_KEY = "ca_passive.prior_year_unallowed_loss.shop";

const inputsWith = (carryover?: number) =>
  ({
    facts:
      carryover === undefined ? [] : [{ key: CARRYOVER_KEY, value: carryover, category: "rental" }],
  }) as unknown as ResolverInputs;

const rental = (overrides: Partial<RentalFactValue>): RentalFactValue => ({
  propertyType: "single_family",
  address: { street: "1 Elm St", city: "Fresno", state: "CA", zip: "93701" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 12000,
  expenses: { taxes: 4000 },
  activeParticipation: true,
  allInvestmentAtRisk: true,
  ...overrides,
});

describe("3885a-F4: a stay of 7 days or less", () => {
  it("is nonpassive when the owner materially participated", () => {
    const value = rental({
      propertyType: "vacation_short_term",
      averageCustomerUseDays: 4,
      materiallyParticipated: true,
    });
    expect(rentalLine1(inputsWith(), KEY, value).passive).toBe(false);
  });

  it("a longer rental stays passive, even with material participation", () => {
    const value = rental({ materiallyParticipated: true });
    expect(rentalLine1(inputsWith(), KEY, value).passive).toBe(true);
  });
});

describe("3885a-F5: a self-rental in California amounts", () => {
  // 100% special allowance federally: a $2,000 federal loss; California's $2,000 of depreciation leaves $6,000 of income.
  const selfRental = rental({
    propertyType: "self_rental",
    depreciation: {
      assets: [
        {
          description: "Shelving",
          placedInService: "2025-03-03",
          cost: 10000,
          recoveryClass: "5_year",
          method: "200DB",
          convention: "HY",
          acquiredAfterJanuary19: true,
        },
      ],
    },
  });

  it("is nonpassive with California net income and no California carryover", () => {
    expect(rentalLine1(inputsWith(0), KEY, selfRental)).toEqual({
      passive: false,
      waitingKeys: [],
    });
  });

  it("asks the California carryover before it decides", () => {
    expect(rentalLine1(inputsWith(), KEY, selfRental)).toEqual({
      passive: undefined,
      waitingKeys: [CARRYOVER_KEY],
    });
  });

  it("is a gap when the net income is more than a carryover above 0", () => {
    expect(rentalLine1(inputsWith(1000), KEY, selfRental).gap).toBe(SELF_RENTAL_CARRYOVER_GAP);
  });

  it("is passive when the carryover is at least the net income", () => {
    expect(rentalLine1(inputsWith(6000), KEY, selfRental).passive).toBe(true);
  });
});
