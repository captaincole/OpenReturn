/*
 * Source: 2025 Form 8959, lines 6, 7, 11 to 13 and 16 and 17; the examples of
 * the 2025 Instructions for Form 8959
 * (irs-8959-inst-2025::sec::amounts-subject-to-additional::b02 to b06,
 * ::line-13::b02).
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_MEDICARE_THRESHOLDS,
  additionalMedicareTax,
  excessMedicareWages,
} from "../../../../src/federal/8959/lines.js";

describe("Form 8959 line 6", () => {
  it.each([
    // label, line 4, line 5, line 6
    ["wages over the threshold", 243500, 200000, 43500],
    ["wages under the threshold", 150000, 200000, 0],
    ["no threshold yet: blank, not all wages", 243500, undefined, undefined],
  ] as Array<[string, number, number | undefined, number | undefined]>)(
    "%s",
    (_, line4, line5, expected) => {
      expect(excessMedicareWages(line4, line5)).toBe(expected);
    },
  );
});

describe("Form 8959 lines 7, 13 and 17", () => {
  it("0.9% of the excess, rounded to the dollar", () => {
    expect(additionalMedicareTax(43500)).toBe(392); // 391.50 rounds up
    expect(additionalMedicareTax(10000)).toBe(90);
  });

  it("an excess of 0 enters 0; a blank excess stays blank", () => {
    expect(additionalMedicareTax(0)).toBe(0);
    expect(additionalMedicareTax(undefined)).toBeUndefined();
  });
});

/* Part II: line 11 is line 9 less line 10, line 12 is line 8 less line 11, neither below 0. */
const partTwo = (selfEmployment: number, medicareWages: number, threshold: number) => {
  const line11 = excessMedicareWages(threshold, medicareWages) as number;
  const line12 = excessMedicareWages(selfEmployment, line11) as number;
  return { line11, line12, line13: additionalMedicareTax(line12) };
};

/* Part III: line 16 is line 14 less line 15; no reduced threshold for RRTA compensation. */
const partThree = (rrta: number, threshold: number) => {
  const line16 = excessMedicareWages(rrta, threshold) as number;
  return { line16, line17: additionalMedicareTax(line16) };
};

const { single, married_filing_jointly: joint } = ADDITIONAL_MEDICARE_THRESHOLDS;
const separate = ADDITIONAL_MEDICARE_THRESHOLDS.married_filing_separately;

describe("Form 8959 instructions, Examples", () => {
  it("Example 1, Ann: $130,000 of self-employment income, single, owes nothing", () => {
    expect(partTwo(130000, 0, single).line12).toBe(0);
  });

  it("Example 2, Bob: $220,000 of self-employment income, single, tax on $20,000", () => {
    expect(partTwo(220000, 0, single)).toEqual({ line11: 200000, line12: 20000, line13: 180 });
  });

  it("Example 3, Carl: wages $130,000 reduce the threshold to $70,000; tax on $75,000", () => {
    expect(excessMedicareWages(130000, single)).toBe(0);
    expect(partTwo(145000, 130000, single)).toEqual({ line11: 70000, line12: 75000, line13: 675 });
  });

  it("Example 4, Don, married filing separately: $75,000 of wages and $150,000 of self-employment income", () => {
    expect(excessMedicareWages(200000, separate)).toBe(75000);
    expect(additionalMedicareTax(75000)).toBe(675);
    expect(partTwo(150000, 200000, separate)).toEqual({ line11: 0, line12: 150000, line13: 1350 });
  });

  it("Example 5, Erin and Frank: joint wages $325,000, tax on $75,000", () => {
    expect(excessMedicareWages(150000 + 175000, joint)).toBe(75000);
  });

  it("Example 6, George and Helen: wages and RRTA compensation are not combined", () => {
    expect(excessMedicareWages(190000, joint)).toBe(0);
    expect(partThree(150000, joint)).toEqual({ line16: 0, line17: 0 });
  });

  it("Example 7, Ishmael and Judy: RRTA compensation does not reduce the self-employment threshold", () => {
    // Line 10 is line 4, Medicare wages only: Judy's $140,000 is on line 14, not line 4.
    expect(partTwo(160000, 0, joint)).toEqual({ line11: 250000, line12: 0, line13: 0 });
    expect(partThree(140000, joint)).toEqual({ line16: 0, line17: 0 });
  });

  it("Line 13 example, Kathleen and Liam: $130,000 of wages, $140,000 of self-employment income, $180", () => {
    expect(partTwo(140000, 130000, joint)).toEqual({ line11: 120000, line12: 20000, line13: 180 });
  });
});

describe("Form 8959 Part III limits", () => {
  it.each([
    ["single, $1 over", 200001, single, 1, 0],
    ["single, at the threshold", 200000, single, 0, 0],
    ["joint, $10,000 over", 260000, joint, 10000, 90],
    ["separate, $75,000 over", 200000, separate, 75000, 675],
  ] as Array<[string, number, number, number, number]>)(
    "%s",
    (_, rrta, threshold, line16, line17) => {
      expect(partThree(rrta, threshold)).toEqual({ line16, line17 });
    },
  );
});
