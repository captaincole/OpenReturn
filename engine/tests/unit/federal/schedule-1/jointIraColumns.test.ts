/*
 * The IRA Deduction Worksheet's two columns on a joint return, as arithmetic.
 * Sources: the 2025 Form 1040 instructions (irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01–b03,
 * ::ira-deduction-worksheet-continued::b01–b03), 26 U.S.C. 219(c) and (g), and
 * the two examples of Pub. 590-A Worksheet 1-2 (irs-pub-590a-2025::sec::keep-for-your-records::b05–b12).
 */

import { describe, expect, it } from "vitest";
import {
  compensationCoversBoth,
  jointIraColumns,
  type JointIraColumnInputs,
} from "../../../../src/federal/schedule-1/iraDeduction.js";
import { leftoverOf } from "../../../../src/federal/schedule-1/iraLine.js";

const person = (inputs: Partial<JointIraColumnInputs> = {}): JointIraColumnInputs => ({
  contributions: 0,
  coveredByPlan: false,
  age50OrOlder: false,
  compensation: 0,
  rothContributions: 0,
  ...inputs,
});
const covered = { coveredByPlan: true };
const older = { age50OrOlder: true };

/* Line 12a and line 12b. */
const deductions = (
  taxpayer: Partial<JointIraColumnInputs>,
  spouse: Partial<JointIraColumnInputs>,
  line5 = 0,
) => {
  const columns = jointIraColumns(person(taxpayer), person(spouse), line5);
  return [columns.taxpayer.line12, columns.spouse.line12];
};

describe("who contributes", () => {
  const pay = { compensation: 60_000 };
  it.each([
    ["the spouse only", pay, { contributions: 7_000 }, [0, 7_000]],
    ["the taxpayer only", { ...pay, contributions: 7_000 }, {}, [7_000, 0]],
    ["both", { ...pay, contributions: 7_000 }, { contributions: 7_000 }, [7_000, 7_000]],
    [
      "the spouse, 50 or older: $8,000",
      { ...pay, contributions: 8_000 },
      { ...older, contributions: 8_000 },
      [7_000, 8_000],
    ],
  ])("%s", (_, taxpayer, spouse, expected) => {
    expect(deductions(taxpayer, spouse)).toEqual(expected);
  });
});

describe("the phase-out by who has a plan at work", () => {
  const pay = { compensation: 60_000 };
  const gives = { ...pay, contributions: 8_000 };
  it.each([
    // The spouse is covered: line 2b is $146,000, and 35% (40% at 50 or older) of line 6.
    ["covered, $126,000: no reduction", 126_000, { ...gives, ...covered }, 7_000],
    ["covered, $136,000: 35% of $10,000", 136_000, { ...gives, ...covered }, 3_500],
    [
      "covered, $133,615 at 53: 40% of $12,385, up to $10",
      133_615,
      { ...gives, ...covered, ...older },
      4_960,
    ],
    ["covered, $145,900: at least $200", 145_900, { ...gives, ...covered }, 200],
    ["covered, $146,000: none", 146_000, { ...gives, ...covered }, 0],
  ])("%s", (_, line5, spouse, expected) => {
    expect(deductions(pay, spouse, line5)).toEqual([0, expected]);
  });
  it.each([
    // Only the taxpayer is covered: the spouse's line 2b is $246,000, and 70% (80%) of line 6.
    ["not covered, $146,000: no reduction", 146_000, gives, 7_000],
    ["not covered, $236,000: no reduction", 236_000, gives, 7_000],
    ["not covered, $241,000: 70% of $5,000", 241_000, gives, 3_500],
    ["not covered, $241,000 at 50: 80% of $5,000", 241_000, { ...gives, ...older }, 4_000],
    ["not covered, $245,900: at least $200", 245_900, gives, 200],
    ["not covered, $246,000: none", 246_000, gives, 0],
  ])("%s", (_, line5, spouse, expected) => {
    expect(deductions({ ...pay, ...covered }, spouse, line5)).toEqual([0, expected]);
  });
  it("nobody covered: the income does not matter", () => {
    expect(deductions(gives, gives, 900_000)).toEqual([7_000, 7_000]);
  });
});

describe("Pub. 590-A Worksheet 1-2 examples", () => {
  it("Example 1: $6,825 goes up to $6,830, and the other spouse has $7,000", () => {
    const taxpayer = { ...covered, compensation: 66_000, contributions: 7_000 };
    const spouse = { compensation: 51_500, contributions: 7_000 };
    expect(deductions(taxpayer, spouse, 126_500)).toEqual([6_830, 7_000]);
  });
  it("Example 2: the spouse with no pay deducts $5,250 and has $1,750 left for Form 8606", () => {
    const taxpayer = { ...covered, compensation: 45_500, contributions: 7_000 };
    const columns = jointIraColumns(person(taxpayer), person({ contributions: 7_000 }), 238_500);
    expect(columns.spouse).toEqual({ line10: 38_500, line11: 7_000, line12: 5_250 });
    expect(leftoverOf(columns.spouse)).toBe(1_750);
  });
});

/* usc-26-2025::sec::s219::c-1 and ::c-2. */
describe("the spousal limit", () => {
  const worker = { compensation: 10_000 };
  const gives7000 = { contributions: 7_000 };
  it.each([
    [
      "the other's deduction comes off: $3,000 is left",
      { ...worker, ...gives7000 },
      [7_000, 3_000],
    ],
    [
      "the other's Roth IRA contributions come off too",
      { ...worker, contributions: 5_000, rothContributions: 2_000 },
      [5_000, 3_000],
    ],
    [
      "the other's excess Roth IRA contribution leaves nothing",
      { ...worker, rothContributions: 12_000 },
      [0, 0],
    ],
  ])("a spouse with no pay: %s", (_, taxpayer, expected) => {
    expect(deductions(taxpayer, gives7000)).toEqual(expected);
  });
  it("the other's nondeductible contributions come off, within the dollar limit", () => {
    // At $200,000 a covered person deducts nothing, so $7,000 of the $9,000 is nondeductible.
    const taxpayer = { ...worker, ...covered, contributions: 9_000 };
    expect(deductions(taxpayer, gives7000, 200_000)).toEqual([0, 3_000]);
  });
  it("a person's own Roth IRA contributions do not lower their own deduction", () => {
    expect(
      deductions({ compensation: 60_000 }, { ...gives7000, rothContributions: 7_000 }),
    ).toEqual([0, 7_000]);
  });
  it("schedule-1-1: with equal pay each has only their own: $14,500, not $15,000", () => {
    const equal = { compensation: 7_500 };
    const taxpayer = { ...equal, ...older, contributions: 8_000 };
    expect(deductions(taxpayer, { ...equal, ...gives7000 })).toEqual([7_500, 7_000]);
  });
  it("the same when the taxpayer is the one with less pay", () => {
    expect(deductions(gives7000, { ...worker, ...gives7000 })).toEqual([3_000, 7_000]);
  });
});

describe("compensation that covers both columns, whoever earned the rest", () => {
  const gives = (compensation: number) => person({ compensation, contributions: 7_000 });
  it("covers both when one amount alone covers either and together they cover all", () => {
    expect(compensationCoversBoth(gives(7_000), gives(7_000))).toBe(true);
    expect(compensationCoversBoth(gives(14_000), gives(0))).toBe(true);
  });
  it("does not when they are short together", () => {
    expect(compensationCoversBoth(gives(13_999), gives(0))).toBe(false);
  });
  it("does not when neither amount covers the larger contribution", () => {
    const taxpayer = person({ ...older, compensation: 7_500, contributions: 8_000 });
    expect(compensationCoversBoth(taxpayer, gives(7_500))).toBe(false);
  });
});
