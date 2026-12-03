/*
 * Source: Pub. 596 Worksheet 1 lines 5–7 and 11–14
 * (irs-pub-596-2025::sec::capital-gain-net-income::b01, ::passive-activities::b01);
 * Form 1040 line 27a, Step 2 questions 2–4 (irs-1040-inst-2025::sec::line-2a-2::b01,
 * ::yes-see-form-4797::b01) and "Form 4797 filers"
 * (::definitions-and-special-rules-2::b03).
 */

import { describe, expect, it } from "vitest";
import type { ActivityAmounts } from "../../../../src/federal/4797/activities.js";
import type { Form4797Lines } from "../../../../src/federal/4797/lines.js";
import type { RentalProperty } from "../../../../src/federal/schedule-e/filingInfo.js";
import {
  earnedIncomeCredit,
  eicTableCredit,
  worksheetCredit,
  type EicAnswers,
  type EicReturn,
} from "../../../../src/federal/schedule-eic/credit.js";
import {
  worksheet1,
  type Worksheet1Info,
} from "../../../../src/federal/schedule-eic/worksheet1.js";

const resolution = (key: string, value: boolean) => ({
  decisionKey: `decisions.scope.must_file_${key}`,
  value,
  derivation: undefined,
});

/* Form 4797 files with a section 1231 gain of `gain` on line 7 and no line 8. */
const form4797 = (gain: number, waitsForLine8 = false): Worksheet1Info => ({
  mustFile: { "form-4797": resolution("form_4797", true) },
  form4797: {
    partIRows: [],
    partIIRows: [],
    partIIIColumns: [],
    partIV: {},
    line7: gain,
    scheduleDGain: waitsForLine8 ? undefined : gain,
    waitsForLine8,
  } satisfies Form4797Lines,
});

const RENTAL: RentalProperty = {
  factKey: "rental.property.a",
  column: "a",
  value: { propertyType: "single_family" },
  passive: true,
};

/* Schedule E files only for Form 4835 farm rentals (no Part I column). */
const farmRentals = (farms: Worksheet1Info["farmRentals"]): Worksheet1Info => ({
  mustFile: { "schedule-e": resolution("schedule_e", true) },
  partIInUse: false,
  farmRentalInUse: true,
  farmRentals: farms,
});

describe("Worksheet 1 lines 6 and 7: a Form 4797 gain", () => {
  it("takes Form 4797's section 1231 gain off Form 1040 line 7a", () => {
    const form = { "form-1040.line.7a": 15_000 };
    expect(worksheet1(form, form4797(15_000), 15_000)).toEqual({ kind: "line14", amount: 0 });
    // Interest of $400 (line 2b) stays; line 7 is at least 0.
    expect(worksheet1(form, form4797(20_000), 15_400)).toEqual({ kind: "line14", amount: 400 });
  });

  it("waits while Form 4797 line 8's answer is missing", () => {
    const form = { "form-1040.line.7a": 15_000 };
    expect(worksheet1(form, form4797(15_000, true), 15_000)).toEqual({ kind: "waiting" });
  });

  it("adds a passive rental's ordinary gain on Form 4797 (lines 11 and 13)", () => {
    const amounts: ActivityAmounts[] = [{ key: RENTAL.factKey, ordinary: 3_000, total: 3_000 }];
    const sold = (rental: RentalProperty): Worksheet1Info => ({
      ...form4797(0),
      form4797Activities: {
        amounts,
        section1231: [{ key: RENTAL.factKey, amount: 0 }],
        waiting: false,
      },
      rentalProperties: [rental],
    });
    expect(worksheet1({}, sold(RENTAL), 500)).toEqual({ kind: "line14", amount: 3_500 });
    const nonpassive = sold({ ...RENTAL, passive: false });
    expect(worksheet1({}, nonpassive, 500)).toEqual({ kind: "line14", amount: 500 });
  });
});

describe("Worksheet 1 lines 11 and 12: Schedule E line 40 (Form 4835)", () => {
  it("adds a passive farm rental's net income", () => {
    const info = farmRentals([{ factKey: "farm_rental.a", net: 15_000, nonpassive: false }]);
    expect(worksheet1({}, info, 200)).toEqual({ kind: "line14", amount: 15_200 });
  });

  it("leaves out a real estate professional's farm rental, and nets a passive loss to 0", () => {
    const active = farmRentals([{ factKey: "farm_rental.a", net: 15_000, nonpassive: true }]);
    expect(worksheet1({}, active, 200)).toEqual({ kind: "line14", amount: 200 });
    const loss = farmRentals([{ factKey: "farm_rental.a", net: -4_000, nonpassive: false }]);
    expect(worksheet1({}, loss, 200)).toEqual({ kind: "line14", amount: 200 });
  });

  it("waits while the passive answer or line 40 waits, and carries a farm's gap", () => {
    const open = farmRentals([{ factKey: "farm_rental.a", net: 15_000 }]);
    expect(worksheet1({}, open, 200)).toEqual({ kind: "waiting" });
    const gap = farmRentals([{ factKey: "farm_rental.a", net: { gap: "no Form 6198" } }]);
    expect(worksheet1({}, gap, 200)).toEqual({ kind: "unsupported", reason: "no Form 6198" });
  });
});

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

// Single, one qualifying child, $15,000 of wages and a $15,000 Form 4797 gain: AGI $30,000.
const SALE: EicReturn = {
  filingStatus: "single",
  agi: 30_000,
  investmentIncome: 0,
  worksheet1: { kind: "line14", amount: 0 },
  earnedIncome: 15_000,
  worksheetB: false,
  taxpayerSsn: "400-00-0001",
  taxpayerDob: "01/01/1981",
};

describe("earnedIncomeCredit with Form 4797 (Step 2, question 3)", () => {
  it("credits a filer whose Form 4797 gain puts Step 2's sum over $11,950", () => {
    const credit = worksheetCredit(15_000, 30_000, 1, false);
    expect(credit).toBe(3_261);
    expect(eicTableCredit(15_000, 1, false)).toBe(4_328);
    expect(earnedIncomeCredit(SALE, ANSWERED)).toEqual({ kind: "credit", amount: credit });
  });

  it("waits, not stops, while Worksheet 1 waits", () => {
    expect(earnedIncomeCredit({ ...SALE, worksheet1: { kind: "waiting" } }, ANSWERED)).toEqual({
      kind: "waiting",
    });
  });
});
