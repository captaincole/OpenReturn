/*
 * Source: Pub. 596 Rule 11 (irs-pub-596-2025::sec::rule-11-you-must-meet-the::b01,
 * ::b02), which the Form 1040 instructions send a return with a 2025 death to
 * (irs-1040-inst-2025::sec::no-continue-5::b02): "Death of spouse. If you are
 * filing a joint return with your spouse who died in 2025, you meet the age
 * test if you are at least age 25 but under age 65 at the end of 2025, or your
 * spouse was at least age 25 but under age 65 at the time of death." "Death of
 * taxpayer. A taxpayer who died in 2025 meets the age test if the taxpayer was
 * at least age 25 but under age 65 at the time of death. A taxpayer is
 * considered to reach age 25 on the day before the taxpayer's 25th birthday."
 */

import { describe, expect, it } from "vitest";
import {
  earnedIncomeCredit,
  type EicAnswers,
  type EicReturn,
} from "../../../../src/federal/schedule-eic/credit.js";
import { noChildEicAge } from "../../../../src/federal/schedule-eic/noChildAge.js";

const NO_CHILD: EicAnswers = {
  qualifyingChildren: 0,
  childrenWithSsn: 0,
  childrenOpen: false,
  nonresidentAlien: false,
  qualifyingChildOfAnother: false,
  mainHomeInUs: true,
  claimableAsDependent: false,
  deniedInEarlierYear: false,
  barredByIrs: false,
};

const SINGLE: EicReturn = {
  filingStatus: "single",
  agi: 10_000,
  investmentIncome: 0,
  earnedIncome: 10_000,
  worksheetB: false,
  taxpayerSsn: "400-00-0001",
  taxpayerDob: "02/14/2000",
};

const death = (month: number, day: number) => ({ month, day, year: 2025 });

describe("the age test without a qualifying child, with a death in 2025", () => {
  it("tests a person who died at the date of death, reaching an age the day before the birthday", () => {
    expect(noChildEicAge("02/14/2000", death(2, 12))).toBe(false);
    expect(noChildEicAge("02/14/2000", death(2, 13))).toBe(true);
    expect(noChildEicAge("11/15/1960", death(8, 10))).toBe(true);
    expect(noChildEicAge("11/15/1960", death(11, 14))).toBe(false);
    expect(noChildEicAge("11/15/1960", undefined)).toBe(false);
  });

  it("takes no credit for a single filer who died at 24", () => {
    const died = { ...SINGLE, taxpayerDeath: death(2, 12) };
    expect(earnedIncomeCredit(SINGLE, NO_CHILD)).toEqual({ kind: "credit", amount: 649 });
    expect(earnedIncomeCredit(died, NO_CHILD)).toEqual({ kind: "none", checkLine27c: false });
  });

  it("credits a joint return whose spouse died at 64, the taxpayer being 67", () => {
    const joint: EicReturn = {
      ...SINGLE,
      filingStatus: "married_filing_jointly",
      taxpayerDob: "03/01/1958",
      spouseSsn: "400-00-0002",
      spouseDob: "11/15/1960",
      spouseDeath: death(8, 10),
    };
    expect(earnedIncomeCredit(joint, NO_CHILD)).toEqual({ kind: "credit", amount: 649 });
    expect(earnedIncomeCredit({ ...joint, spouseDeath: undefined }, NO_CHILD)).toEqual({
      kind: "none",
      checkLine27c: false,
    });
  });
});
