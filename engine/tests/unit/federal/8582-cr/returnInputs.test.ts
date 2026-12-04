/*
 * What Form 8582-CR takes from the rest of the return (returnInputs.ts): the
 * tax attributable to an amount with Schedule J (8582-cr-F10), modified AGI
 * with a nonpassive loss and net passive income (8582-cr-F11), and net passive
 * income from Form 4835 without Form 8582 (8582-cr-F12).
 */

import { describe, expect, it } from "vitest";
import {
  makeFarmAveragingBaseYearFactKey,
  type FarmAveragingBaseYearFactValue,
} from "../../../../src/facts/index.js";
import type { PassiveLimitInfo } from "../../../../src/federal/8582-cr/filingInfo.js";
import {
  magiOf,
  netPassiveIncomeOf,
  taxAttributableOf,
} from "../../../../src/federal/8582-cr/returnInputs.js";
import { baseYears } from "../../../../src/federal/schedule-j/baseYears.js";
import type { ResolverInputs } from "../../../../src/resolverInputs.js";

const files = (...ids: string[]) =>
  Object.fromEntries(
    ids.map((id) => [id, { decisionKey: "test", value: true, derivation: undefined }]),
  );

const isGap = (value: unknown) => (value as { unsupported?: boolean }).unsupported === true;

describe("the tax attributable with Schedule J (8582-cr-F10, line-6::b01 * note)", () => {
  const yearFact = (taxableIncome: number): FarmAveragingBaseYearFactValue => ({
    filingStatus: "single",
    taxableIncome,
    sectionOneTax: 1_000,
  });
  const known = baseYears({
    factByKey: new Map([
      [makeFarmAveragingBaseYearFactKey(2022), yearFact(10_000)],
      [makeFarmAveragingBaseYearFactKey(2023), yearFact(10_000)],
      [makeFarmAveragingBaseYearFactKey(2024), yearFact(10_000)],
    ]),
  } as unknown as ResolverInputs);
  if (known.kind !== "known") throw new Error("base years");

  /*
   * A single farmer with $100,000 of taxable income and $60,000 of elected
   * farm income: Schedule J taxes $40,000 at 2025 rates (line 3). Without
   * $20,000 of net passive income, line 3 is $20,000: both in the 12% rows,
   * so the tax attributable is $2,400, not the 22% of $20,000 ($4,400) that
   * the tax on all of taxable income gives.
   */
  it("refigures Schedule J on taxable income less the amount", () => {
    const info = {
      filingStatus: "single",
      mustFile: files("schedule-j"),
      scheduleJ: { election: { electedFarmIncome: 60_000 }, baseYears: known.years },
    } as unknown as PassiveLimitInfo;
    const tax = taxAttributableOf({ "form-1040.line.15": 100_000, "form-1040.line.3a": 0 }, info);
    expect(typeof tax).toBe("function");
    expect((tax as (amount: number) => number)(20_000)).toBe(2_400);
  });

  it("waits while Schedule J's answers are not known", () => {
    const info = {
      filingStatus: "single",
      mustFile: files("schedule-j"),
    } as unknown as PassiveLimitInfo;
    expect(taxAttributableOf({ "form-1040.line.15": 100_000 }, info)).toBe("waiting");
  });
});

describe("modified AGI with a nonpassive loss and net passive income (8582-cr-F11, line-10::b01)", () => {
  /*
   * A single filer with a $50,000 Schedule C loss and $160,000 of net passive
   * income (Form 8582 line 3): "combine all the amounts used to figure
   * adjusted gross income", so modified AGI is $110,000, not $160,000.
   */
  it("adds net passive income to the loss before the floor at zero", () => {
    const info: PassiveLimitInfo = {
      filingStatus: "single",
      hasBusiness: true,
      mustFile: files("form-8582"),
    };
    const form = {
      "schedule-1.0.line.3": -50_000,
      "form-8582.0.line.3_combined": 160_000,
    };
    expect(magiOf(form, info)).toBe(110_000);
  });

  it("is not below zero", () => {
    const info: PassiveLimitInfo = {
      filingStatus: "single",
      hasBusiness: true,
      mustFile: files("form-8582"),
    };
    const form = { "schedule-1.0.line.3": -50_000, "form-8582.0.line.3_combined": 10_000 };
    expect(magiOf(form, info)).toBe(0);
  });
});

describe("net passive income from Form 4835 without Form 8582 (8582-cr-F12, line-6::b01)", () => {
  const withFarm = (farmRentals: PassiveLimitInfo["farmRentals"]): PassiveLimitInfo => ({
    filingStatus: "single",
    mustFile: files("form-4835"),
    farmRentals,
  });

  it("a passive farm rental's $20,000 of net income is net passive income", () => {
    const info = withFarm([{ factKey: "farm_rental.north", net: 20_000, nonpassive: false }]);
    expect(netPassiveIncomeOf({}, info)).toBe(20_000);
    expect(magiOf({}, info)).toBe(20_000);
  });

  it("a real estate professional's materially participated farm rental is not", () => {
    const info = withFarm([{ factKey: "farm_rental.north", net: 20_000, nonpassive: true }]);
    expect(netPassiveIncomeOf({}, info)).toBe(0);
  });

  it("waits while the passive answer is not known", () => {
    const info = withFarm([{ factKey: "farm_rental.north", net: 20_000 }]);
    expect(netPassiveIncomeOf({}, info)).toBe("waiting");
  });

  it("a farm rental's gap is the gap of line 6", () => {
    const info = withFarm([
      { factKey: "farm_rental.north", net: { gap: "test gap" }, nonpassive: false },
    ]);
    expect(isGap(netPassiveIncomeOf({}, info))).toBe(true);
  });
});
