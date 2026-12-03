/* Source: 2025 Form 5695 and instructions, Part II. */

import { describe, expect, it } from "vitest";
import type { EnergyImprovementItem } from "../../../../src/facts/index.js";
import type { Form5695FilingInfo } from "../../../../src/federal/5695/filingInfo.js";
import {
  allocatedLimit,
  costOf,
  credit,
  creditableCost,
  isQmid,
  itemsOf,
  needsQmid,
  paidByAllOccupants,
  sectionAApplies,
  sectionAQualifies,
  sectionBQualifies,
  total,
} from "../../../../src/federal/5695/partII.js";

const door = (cost: number): EnergyImprovementItem => ({ kind: "exterior_door", cost });
const ac = (cost: number): EnergyImprovementItem => ({ kind: "central_air_conditioner", cost });

/* Lines 17a–17c Yes, an owned main home, 17e No, 21b Yes: every answer that lets the credit through. */
const YES = {
  homeEnergyMainHomeInUs: true,
  homeEnergyOriginalUser: true,
  homeEnergyOwnsMainHome: true,
  homeEnergyLastsFiveYears: true,
  homeEnergyNewConstruction: false,
  homeEnergyPlacedInServiceByYou: true,
};
const BOTH = [door(800), ac(2100)];

describe("section qualification", () => {
  it.each([
    // label, info, A applies (17d–17e), A qualifies (18–20), B qualifies
    ["all answers allow it, both kinds", { ...YES, energyItems: BOTH }, true, true, true],
    [
      "17e Yes (new home construction): skip 18a–20d",
      { ...YES, homeEnergyNewConstruction: true, energyItems: BOTH },
      true,
      false,
      true,
    ],
    [
      "17e not answered",
      { ...YES, homeEnergyNewConstruction: undefined, energyItems: BOTH },
      true,
      false,
      true,
    ],
    [
      "17c No (lasts 5 years)",
      { ...YES, homeEnergyLastsFiveYears: false, energyItems: BOTH },
      false,
      false,
      true,
    ],
    [
      "17a/21a No (main home in US)",
      { ...YES, homeEnergyMainHomeInUs: false, energyItems: BOTH },
      false,
      false,
      false,
    ],
    [
      "17b No (original user): Section B still qualifies",
      { ...YES, homeEnergyOriginalUser: false, energyItems: BOTH },
      false,
      false,
      true,
    ],
    [
      "21b No (placed in service by you): Section A still applies",
      { ...YES, homeEnergyPlacedInServiceByYou: false, energyItems: BOTH },
      true,
      true,
      false,
    ],
    [
      "a main home the taxpayer did not own: no Section A",
      { ...YES, homeEnergyOwnsMainHome: false, energyItems: BOTH },
      false,
      false,
      true,
    ],
    ["answers not given", { energyItems: BOTH }, false, false, false],
    ["doors only", { ...YES, energyItems: [door(800)] }, true, true, false],
    ["no items", YES, false, false, false],
  ] as Array<[string, Form5695FilingInfo, boolean, boolean, boolean]>)(
    "%s",
    (_, info, aApplies, aQualifies, bQualifies) => {
      expect([sectionAApplies(info), sectionAQualifies(info), sectionBQualifies(info)]).toEqual([
        aApplies,
        aQualifies,
        bQualifies,
      ]);
    },
  );
});

describe("itemsOf / costOf", () => {
  it("lists the items of one kind, most expensive first", () => {
    const info = { energyItems: [door(685), ac(400), door(1020), door(920)] };
    expect(itemsOf(info, "exterior_door").map((i) => i.cost)).toEqual([1020, 920, 685]);
  });

  it("adds the cents, then rounds the total", () => {
    expect(costOf([door(100.3), door(100.3)])).toBe(201);
  });

  it("is blank, not 0, when there are no items", () => {
    expect(costOf([])).toBeUndefined();
  });
});

describe("credit", () => {
  it.each([
    // amount, cap, credit
    [1020, 250, 250], // one door: 306 → the $250 cap
    [1720, Infinity, 516], // other doors: no cap of their own
    [2000, 600, 600], // central air: 600 → the $600 cap
    [1001, 1200, 300], // 300.30 rounds down
    [1005, 1200, 302], // 301.50 rounds up
  ])("30%% of %d, at most %d, is %d", (amount, cap, expected) => {
    expect(credit(amount, cap)).toBe(expected);
  });

  it("stays blank when the line is blank", () => {
    expect(credit(undefined, 600)).toBeUndefined();
  });
});

describe("total", () => {
  it("is blank only when every value is blank", () => {
    expect(total(undefined, undefined)).toBeUndefined();
    expect(total(undefined, 0)).toBe(0);
    expect(total(250, undefined, 600)).toBe(850);
  });
});

describe("joint occupancy (section-b-residential-energy-property::b04)", () => {
  const shared = (cost: number, totalPaidByAllOccupants: number): EnergyImprovementItem => ({
    kind: "central_air_conditioner",
    cost,
    totalPaidByAllOccupants,
  });

  it("the limit times the share paid when all occupants' credit is over the limit", () => {
    // All occupants: 30% of 9,000 is 2,700, over $600: 600 x 4,000 / 9,000 = 267.
    expect(allocatedLimit(credit(4_000, 600), [shared(4_000, 9_000)], 600)).toBe(267);
  });

  it("30% of the taxpayer's cost when all occupants' credit is under the limit", () => {
    expect(allocatedLimit(credit(1_000, 600), [shared(1_000, 1_500)], 600)).toBe(300);
  });

  it("never more than the limit, and unchanged with no other occupant", () => {
    expect(allocatedLimit(credit(5_000, 600), [ac(5_000)], 600)).toBe(600);
    expect(paidByAllOccupants([ac(1_000), shared(2_000, 5_000)])).toBe(6_000);
  });
});

describe("QMID (part-ii::b01)", () => {
  it.each([
    ["insulation", false],
    ["home_energy_audit", false],
    ["exterior_door", true],
    ["window_skylight", true],
    ["heat_pump", true],
    ["enabling_property", true],
  ] as const)("%s needs a QMID: %s", (kind, needed) => {
    expect(needsQmid(kind)).toBe(needed);
  });
});

describe("a valid QMID: four letters or digits (what-s-new::b01)", () => {
  it.each([
    ["C1A1", true],
    ["abcd", true],
    ["C1A", false],
    ["C1A12", false],
    ["C1-1", false],
    ["", false],
    [undefined, false],
  ] as const)("%s is valid: %s", (qmid, valid) => {
    expect(isQmid(qmid)).toBe(valid);
  });
});

describe("the nonbusiness share (who-can-take-the-credits::b02)", () => {
  it.each([
    [undefined, 2_000],
    [100, 2_000],
    [80, 2_000],
    [79.5, 1_590],
    [70, 1_400],
    [0, 0],
  ])("%s%% nonbusiness use of $2,000 counts %d", (nonbusinessUsePercent, expected) => {
    expect(creditableCost({ kind: "insulation", cost: 2_000, nonbusinessUsePercent })).toBe(
      expected,
    );
  });
});
