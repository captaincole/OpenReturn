/*
 * The earned income that other forms read from Schedule SE's new lines: Form
 * 2441 lines 4 and 5 (line 4b and church employee income), the EIC (Step 5 and
 * Worksheet B with church employee income) and Schedule 8812 line 18a (a gap,
 * as for every Schedule SE filer).
 */

import { describe, expect, it } from "vitest";
import type { Form2441FilingInfo } from "../../../../src/federal/2441/filingInfo.js";
import { earnedIncome } from "../../../../src/federal/2441/lines.js";
import { selfEmployedForLine18a } from "../../../../src/federal/schedule-8812/earnedIncomeGap.js";
import { eicTableCredit } from "../../../../src/federal/schedule-eic/credit.js";
import { eicOutcome } from "../../../../src/federal/schedule-eic/outcome.js";

const SINGLE: Form2441FilingInfo = {
  filingStatus: "single",
  dependentCareProviders: [],
  dependentCarePersons: [],
  dependentCarePriorYearExpensesPaid: 0,
  hasBusiness: true,
};

/*
 * Church employee income of $20,000 alone: line 5b 18,470, line 12 2,826,
 * line 13 and Schedule 1 line 15 1,413 (lines 3 and 4b blank, line 4c -0-).
 */
const CHURCH_ONLY = {
  "form-1040.line.1a": 20000,
  "form-1040.line.1z": 20000,
  "schedule-se.0.line.4c": 0,
  "schedule-se.0.line.5a": 20000,
  "schedule-se.0.line.13": 1413,
  "schedule-1.1.line.15": 1413,
};

describe("Form 2441 lines 4 and 5 (irs-2441-inst-2025::sec::lines-4-and-5::b01)", () => {
  it("the nonfarm optional method: line 1z + lines 3 and 4b − Schedule 1 line 15", () => {
    // caraline's lines: 31,500 + 0 + 6,000 − 459.
    const form = {
      "form-1040.line.1z": 31500,
      "schedule-se.0.line.3": 0,
      "schedule-se.0.line.4b": 6000,
      "schedule-se.0.line.4c": 6000,
      "schedule-1.1.line.15": 459,
    };
    expect(earnedIncome(form, SINGLE)).toEqual({ yours: 37041, spouse: 37041 });
  });
  it("church employee income only: (line 1z − 5a) + (lines 3, 4b and 5a − line 15)", () => {
    // (20,000 − 20,000) + (0 + 0 + 20,000 − 1,413) = 18,587.
    expect(earnedIncome(CHURCH_ONLY, SINGLE)).toEqual({ yours: 18587, spouse: 18587 });
  });
});

describe("EIC with church employee income (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b01)", () => {
  it("Step 5 takes off line 5a and Worksheet B line 1b adds it back", () => {
    // $15,000 of church wages: line 5b 13,853, line 12 2,120, line 13 1,060.
    const form = {
      "form-1040.line.1a": 15000,
      "form-1040.line.1z": 15000,
      "form-1040.line.11b": 13940,
      "schedule-se.0.line.4c": 0,
      "schedule-se.0.line.5a": 15000,
      "schedule-se.0.line.13": 1060,
    };
    const info = {
      mustFile: { "schedule-se": { ok: true, value: true } },
      filingStatus: "single",
      taxpayerSSN: "400-00-0501",
      taxpayerDateOfBirth: "05/01/1990",
      earnedIncomeCredit: {
        qualifyingChildren: 0,
        childrenWithSsn: 0,
        childrenOpen: false,
        nonresidentAlien: false,
        qualifyingChildOfAnother: false,
        mainHomeInUs: true,
        claimableAsDependent: false,
        deniedInEarlierYear: false,
        barredByIrs: false,
        selfEmployed: false,
        statutoryEmployee: false,
        openDependentKeys: [],
      },
    } as unknown as Parameters<typeof eicOutcome>[1];
    // Worksheet B: (0 + 0 + 15,000) − 1,060 + (15,000 − 15,000) = 13,940, the AGI too.
    const credit = eicTableCredit(13940, 0, false);
    expect(credit).toBeGreaterThan(0);
    expect(eicOutcome(form, info)).toEqual({ kind: "credit", amount: credit });
  });
});

describe("Schedule 8812 line 18a (irs-1040s8-inst-2025::sec::earned-income-worksheet::b04)", () => {
  it("church employee income alone sends line 18a to the Earned Income Worksheet: a gap", () => {
    expect(selfEmployedForLine18a(CHURCH_ONLY, {})).toBe(true);
  });
  it("wages alone do not", () => {
    expect(selfEmployedForLine18a({ "form-1040.line.1z": 20000 }, {})).toBe(false);
  });
});
