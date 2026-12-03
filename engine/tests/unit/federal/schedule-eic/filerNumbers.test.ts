/*
 * Source: irs-1040-inst-2025, line 27a, Step 1, question 2
 * (::yes-continue-no-stop-8::b01, ::yes-continue-no-stop-9::b01): "Do you, and
 * your spouse if filing a joint return, have a social security number ... valid
 * for EIC purposes? ... No. You can't take the credit. Check the box on line
 * 27c." Pub. 596 Rule 2 (irs-pub-596-2025::sec::rule-2-you-must-have-a-valid::b01);
 * section 32(m).
 */

import { describe, expect, it } from "vitest";
import {
  earnedIncomeCredit,
  eicTableCredit,
  type EicAnswers,
  type EicReturn,
} from "../../../../src/federal/schedule-eic/credit.js";

const ANSWERED: EicAnswers = {
  qualifyingChildren: 1,
  childrenWithSsn: 1,
  childrenOpen: false,
  nonresidentAlien: false,
  qualifyingChildOfAnother: false,
  mainHomeInUs: true,
  claimableAsDependent: false,
  deniedInEarlierYear: false,
  barredByIrs: false,
};

// A single filer with one qualifying child and $15,000 of wages: $4,328 with an SSN.
const SINGLE: EicReturn = {
  filingStatus: "single",
  agi: 15_000,
  investmentIncome: 0,
  earnedIncome: 15_000,
  worksheetB: false,
  taxpayerSsn: "900-70-1234",
  taxpayerDob: "01/01/1981",
};
const CREDIT = { kind: "credit", amount: eicTableCredit(15_000, 1, false) };
const NO_CREDIT_BOX = { kind: "none", checkLine27c: true };

describe("Step 1, question 2: a filer's number must be an SSN", () => {
  it("takes no credit and checks line 27c for a filer with an ITIN", () => {
    expect(CREDIT.amount).toBe(4_328);
    expect(earnedIncomeCredit(SINGLE, { ...ANSWERED, taxpayerItin: true })).toEqual(NO_CREDIT_BOX);
  });

  it("waits for the answer on a number that starts with 9, and credits an SSN", () => {
    expect(earnedIncomeCredit(SINGLE, ANSWERED)).toEqual({ kind: "waiting" });
    expect(earnedIncomeCredit(SINGLE, { ...ANSWERED, taxpayerItin: false })).toEqual(CREDIT);
    expect(earnedIncomeCredit({ ...SINGLE, taxpayerSsn: "400-70-1234" }, ANSWERED)).toEqual(CREDIT);
  });

  it("needs both spouses' SSNs on a joint return", () => {
    const joint: EicReturn = {
      ...SINGLE,
      filingStatus: "married_filing_jointly",
      taxpayerSsn: "400-70-1234",
      spouseSsn: "900-70-1235",
    };
    expect(earnedIncomeCredit(joint, { ...ANSWERED, spouseItin: true })).toEqual(NO_CREDIT_BOX);
    expect(earnedIncomeCredit(joint, ANSWERED)).toEqual({ kind: "waiting" });
    expect(earnedIncomeCredit(joint, { ...ANSWERED, spouseItin: false }).kind).toBe("credit");
  });

  it("stops at question 1 over the AGI limit before the number is read", () => {
    expect(
      earnedIncomeCredit({ ...SINGLE, agi: 60_000 }, { ...ANSWERED, taxpayerItin: true }),
    ).toEqual({ kind: "none", checkLine27c: false });
  });
});
