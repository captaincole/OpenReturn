/*
 * Earned income disregards community property laws, while AGI keeps Form 8958
 * column B (1040-F20 re-check, 10 December). A California registered domestic
 * partner files single: "Your earned income for the EIC doesn't include any
 * amount earned by your partner. Your earned income includes the entire amount
 * you earned" (irs-pub-596-2025::sec::income-that-is-not-earned-income::b02).
 * Schedule 8812's Earned Income Worksheet and Form 2441 say the same
 * (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01,
 * irs-pub-503-2025::sec::earned-income-limit::b02).
 */

import { describe, expect, it } from "vitest";
import { earnedIncome as form2441EarnedIncome } from "../../../../src/federal/2441/lines.js";
import { earnedIncome as schedule8812EarnedIncome } from "../../../../src/federal/schedule-8812/worksheetB.js";
import { eicOutcome } from "../../../../src/federal/schedule-eic/outcome.js";
import { ssn } from "../../../../src/values.js";

type Info = Parameters<typeof eicOutcome>[1];
type Form = Parameters<typeof eicOutcome>[0];

/* Form 1040 with line 1z and AGI both at column B: wages are the only income. */
const form = (columnB: number): Form =>
  ({
    "form-1040.line.1z": columnB,
    "form-1040.line.11b": columnB,
    "form-1040.line.2a": undefined,
    "form-1040.line.2b": undefined,
    "form-1040.line.3b": undefined,
    "form-1040.line.7a": undefined,
  }) as Form;

const decided = (value: boolean) => ({ decisionKey: "test", value, derivation: undefined });

/* A single filer with one qualifying child; with `split`, Form 8958 files with the wage totals. */
function info(split?: { taxpayerShare: number; ownItems: number }): Info {
  return {
    filingStatus: "single",
    taxpayerSSN: ssn("400-00-0001"),
    taxpayerDateOfBirth: "05/01/1990",
    mustFile: {
      "schedule-se": decided(false),
      ...(split === undefined ? {} : { "form-8958": decided(true) }),
    },
    earnedIncomeCredit: {
      qualifyingChildren: 1,
      childrenWithSsn: 1,
      childrenOpen: false,
      nonresidentAlien: false,
      qualifyingChildOfAnother: false,
      deniedInEarlierYear: false,
      barredByIrs: false,
      selfEmployed: false,
      statutoryEmployee: false,
      openDependentKeys: [],
    },
    form8958Shares: split === undefined ? undefined : { wages: { kind: "amounts", ...split } },
  } as Info;
}

describe("EIC earned income on a return with Form 8958", () => {
  it("the filer earned nothing: half of the partner's $30,000 is AGI, not earned income", () => {
    const outcome = eicOutcome(form(15_000), info({ taxpayerShare: 15_000, ownItems: 0 }));
    expect(outcome).toMatchObject({ kind: "none" });
  });

  it("the filer earned $30,000 and line 1a holds half: the EIC uses $30,000 of earned income", () => {
    const split = eicOutcome(form(15_000), info({ taxpayerShare: 15_000, ownItems: 30_000 }));
    // The same filer with $30,000 of earned income and $15,000 of AGI, no Form 8958.
    const own = eicOutcome({ ...form(15_000), "form-1040.line.1z": 30_000 } as Form, info());
    expect(own).toMatchObject({ kind: "credit" });
    expect(split).toEqual(own);
    // Column B as earned income would give the full $4,328 of a one-child credit.
    expect(split).not.toEqual({ kind: "credit", amount: 4_328 });
  });

  it("Schedule 8812 line 18a: the filer's own wages, not column B", () => {
    const worksheetInfo = info({ taxpayerShare: 15_000, ownItems: 30_000 }) as Parameters<
      typeof schedule8812EarnedIncome
    >[1];
    expect(schedule8812EarnedIncome(form(15_000), worksheetInfo)).toBe(30_000);
  });

  it("Form 2441 lines 4 and 5: the filer's own wages, not column B", () => {
    const careInfo = {
      ...info({ taxpayerShare: 15_000, ownItems: 0 }),
      hasBusiness: false,
      hasFarm: false,
    } as Parameters<typeof form2441EarnedIncome>[1];
    expect(form2441EarnedIncome(form(15_000), careInfo)).toEqual({ yours: 0, spouse: 0 });
  });
});
