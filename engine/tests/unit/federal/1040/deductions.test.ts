/* Source: 2025 Form 1040 instructions, lines 12e and 14. */

import { describe, expect, it } from "vitest";
import {
  line12dSpouseBlind,
  line12dSpouseBornBeforeJan2_1961,
  line12dYouBornBeforeJan2_1961,
} from "../../../../src/federal/1040/adjustmentsAndDeductions.js";
import { awaitsSchedule1A, standardDeduction } from "../../../../src/federal/1040/deductions.js";
import type { Form1040FilingInfo } from "../../../../src/federal/1040/filingInfo.js";

const MFS = "married_filing_separately" as const;

describe("standardDeduction (line 12e)", () => {
  it.each([
    // label, info, 12e
    ["single, under 65", { filingStatus: "single", taxpayerBornBeforeJan2_1961: false }, 15750],
    [
      "single, born before 1961",
      { filingStatus: "single", taxpayerBornBeforeJan2_1961: true },
      17750,
    ],
    [
      "MFS, spouse does not itemize and is under 65, born before 1961",
      {
        filingStatus: MFS,
        spouseItemizesSeparately: false,
        taxpayerBornBeforeJan2_1961: true,
        spouseBornBeforeJan2_1961: false,
      },
      17350,
    ],
    [
      "MFS, spouse itemizes (Exception 2)",
      { filingStatus: MFS, spouseItemizesSeparately: true, taxpayerBornBeforeJan2_1961: true },
      0,
    ],
    [
      "MFS, spouse answer missing",
      { filingStatus: MFS, taxpayerBornBeforeJan2_1961: true },
      undefined,
    ],
    /*
     * One box for each filer who is blind, at the age box's amount: "multiply the
     * number on line 1 by $1,600 ($2,000 if single or head of household)"
     * (irs-1040-inst-2025::sec::line-16::b03, and the chart in b04).
     */
    [
      "single, blind",
      { filingStatus: "single", taxpayerBornBeforeJan2_1961: false, taxpayerBlind: true },
      17750,
    ],
    [
      "single, born before 1961 and blind",
      { filingStatus: "single", taxpayerBornBeforeJan2_1961: true, taxpayerBlind: true },
      19750,
    ],
    [
      "joint, both born before 1961 and blind",
      {
        filingStatus: "married_filing_jointly",
        taxpayerBornBeforeJan2_1961: true,
        spouseBornBeforeJan2_1961: true,
        taxpayerBlind: true,
        spouseBlind: true,
      },
      37900,
    ],
    [
      "joint, only the spouse is blind",
      {
        filingStatus: "married_filing_jointly",
        taxpayerBornBeforeJan2_1961: false,
        spouseBornBeforeJan2_1961: false,
        spouseBlind: true,
      },
      33100,
    ],
    // "Don't check any boxes for your spouse if your filing status is head of household" (line-12d::b01).
    [
      "head of household, blind: a spouse box does not count",
      {
        filingStatus: "head_of_household",
        taxpayerBornBeforeJan2_1961: false,
        taxpayerBlind: true,
        spouseBlind: true,
      },
      25625,
    ],
    [
      "MFS, blind, the spouse had income: the spouse box does not count",
      {
        filingStatus: MFS,
        spouseItemizesSeparately: false,
        form1040Answers: { separateSpouseNoIncome: false },
        taxpayerBornBeforeJan2_1961: false,
        taxpayerBlind: true,
        spouseBlind: true,
      },
      17350,
    ],
    ["no filing status", { taxpayerBornBeforeJan2_1961: false }, undefined],
    ["birth date missing", { filingStatus: "single" }, undefined],
  ] as Array<[string, Form1040FilingInfo, number | undefined]>)("%s", (_, info, expected) => {
    expect(standardDeduction(info)).toBe(expected);
  });
});

const files1A = (value: boolean): Form1040FilingInfo => ({
  mustFile: {
    "schedule-1-a": {
      decisionKey: "decisions.scope.must_file_schedule_1_a",
      value,
      derivation: undefined,
    },
  },
});

describe("awaitsSchedule1A (line 14 blocks)", () => {
  it.each([
    ["Schedule 1-A filed, line 38 blank", files1A(true), undefined, true],
    ["Schedule 1-A filed, line 38 computed", files1A(true), 6000, false],
    ["Schedule 1-A not filed", files1A(false), undefined, false],
    ["no Schedule 1-A resolution", {}, undefined, false],
  ] as Array<[string, Form1040FilingInfo, number | undefined, boolean]>)(
    "%s",
    (_, info, line13b, expected) => {
      expect(awaitsSchedule1A(info, line13b)).toBe(expected);
    },
  );
});

/*
 * Line 12d, "Death of spouse in 2025": a spouse "born before January 2, 1961,
 * but died in 2025 before reaching age 65" gets no box, and "A person is
 * considered to reach age 65 on the day before the person's 65th birthday"
 * (irs-1040-inst-2025::sec::line-12d::b01). A taxpayer who died in 2025 is 65
 * only when 65 or older at death (irs-pub-501-2025, Death of taxpayer;
 * cfr-26-2025::sec::s1.151-1::c-2).
 */
describe("standardDeduction with a death in 2025 (line 12d)", () => {
  const died = (day: number) => ({ month: 2, day, year: 2025 });
  it.each([
    [
      "single, born February 14, 1960, died February 12, 2025: not 65",
      {
        filingStatus: "single",
        taxpayerBornBeforeJan2_1961: true,
        taxpayerDateOfBirth: "02/14/1960",
        datesOfDeath: { taxpayer: died(12) },
      },
      15750,
    ],
    [
      "single, born February 14, 1960, died February 13, 2025: 65",
      {
        filingStatus: "single",
        taxpayerBornBeforeJan2_1961: true,
        taxpayerDateOfBirth: "02/14/1960",
        datesOfDeath: { taxpayer: died(13) },
      },
      17750,
    ],
    [
      "joint, spouse born February 14, 1960, died February 12, 2025: no spouse box",
      {
        filingStatus: "married_filing_jointly",
        taxpayerBornBeforeJan2_1961: false,
        spouseBornBeforeJan2_1961: true,
        spouseDateOfBirth: "02/14/1960",
        datesOfDeath: { spouse: died(12) },
      },
      31500,
    ],
    [
      "joint, spouse born February 14, 1960, died February 13, 2025: the spouse box",
      {
        filingStatus: "married_filing_jointly",
        taxpayerBornBeforeJan2_1961: false,
        spouseBornBeforeJan2_1961: true,
        spouseDateOfBirth: "02/14/1960",
        datesOfDeath: { spouse: died(13) },
      },
      33100,
    ],
  ] as Array<[string, Form1040FilingInfo, number | undefined]>)("%s", (_, info, expected) => {
    expect(standardDeduction(info)).toBe(expected);
  });

  it("leaves the age box unchecked for a decedent who did not reach 65", () => {
    const info = {
      filingStatus: "married_filing_jointly",
      taxpayerBornBeforeJan2_1961: true,
      taxpayerDateOfBirth: "02/14/1960",
      spouseBornBeforeJan2_1961: true,
      spouseDateOfBirth: "02/14/1960",
      datesOfDeath: { taxpayer: died(12), spouse: died(12) },
    } as Form1040FilingInfo;
    expect(line12dYouBornBeforeJan2_1961(undefined, info)).toBeUndefined();
    expect(line12dSpouseBornBeforeJan2_1961(undefined, info)).toBeUndefined();
  });
});

/*
 * "If your filing status is married filing separately and your spouse was born
 * before January 2, 1961, or was blind at the end of 2025, you can check the
 * appropriate box(es) on line 12d if your spouse had no income, isn't filing a
 * return, and can't be claimed as a dependent on another person's return"
 * (irs-1040-inst-2025::sec::line-12d::b01); the chart's MFS rows run to 4 boxes
 * (::single-1::b01).
 */
describe("standardDeduction, married filing separately with a spouse who had no income (line 12d)", () => {
  const answers = (separateSpouseNoIncome: boolean | undefined) =>
    ({ separateSpouseNoIncome }) as Form1040FilingInfo["form1040Answers"];
  const separate = {
    filingStatus: MFS,
    spouseItemizesSeparately: false,
    taxpayerBornBeforeJan2_1961: false,
    spouseBornBeforeJan2_1961: true,
  };
  it.each([
    [
      "spouse 66 with no income: one spouse box",
      { ...separate, form1040Answers: answers(true) },
      17350,
    ],
    [
      "spouse 66 and blind with no income: two spouse boxes",
      { ...separate, spouseBlind: true, form1040Answers: answers(true) },
      18950,
    ],
    [
      "spouse had income or files: no spouse box",
      { ...separate, form1040Answers: answers(false) },
      15750,
    ],
    [
      "the answer is missing: waits",
      { ...separate, form1040Answers: answers(undefined) },
      undefined,
    ],
    [
      "spouse younger than 65 and not blind: no question",
      { ...separate, spouseBornBeforeJan2_1961: false, form1040Answers: answers(undefined) },
      15750,
    ],
    [
      "no income, the spouse's date of birth missing: waits",
      { ...separate, spouseBornBeforeJan2_1961: undefined, form1040Answers: answers(true) },
      undefined,
    ],
  ] as Array<[string, Form1040FilingInfo, number | undefined]>)("%s", (_, info, expected) => {
    expect(standardDeduction(info)).toBe(expected);
  });

  it("checks the spouse boxes on line 12d", () => {
    const info = {
      ...separate,
      spouseBlind: true,
      form1040Answers: answers(true),
    } as Form1040FilingInfo;
    expect(line12dSpouseBornBeforeJan2_1961(undefined, info)).toBe(true);
    expect(line12dSpouseBlind(undefined, info)).toBe(true);
  });
});
