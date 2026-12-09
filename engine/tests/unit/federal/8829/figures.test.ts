/*
 * Form 8829 Part II and Part IV: the published examples with numbers, an owned
 * home with the standard deduction, a casualty loss, and the limits.
 * Sources: Pub. 587 (2025), Deduction Limit and Daycare Facility; 2025
 * Instructions for Form 8829, lines 9–11, 16, 17 and 29.
 */

import { describe, expect, it } from "vitest";
import type { HomeOfficeAnswers } from "../../../../src/facts/index.js";
import {
  DISASTER_CASUALTY_GAP,
  figuresFromLines,
  form8829Figures,
  homeOfficeActualGap,
  homeOfficeActualOpen,
  homeOfficeActualWaits,
} from "../../../../src/federal/8829/lines.js";
import { SPECIAL_DAYCARE_GAP } from "../../../../src/federal/8829/partI.js";

describe("Form 8829, the published examples", () => {
  it("Pub. 587 Daycare Facility, Example 1: Rene deducts $1,755", () => {
    const rene: HomeOfficeAnswers = {
      businessSquareFeet: 1600,
      homeSquareFeet: 3200,
      daycare: { hoursUsed: 3000 },
      allGrossIncomeFromHome: true,
      ownsHome: false,
      // Painting the basement, $500 at the 34.25% share of time: $171.
      direct: { repairsAndMaintenance: 171 },
      indirect: { rent: 8400, utilities: 850 },
    };
    const figures = form8829Figures(rene, 25000);
    expect(figures.line23b).toBe(9250);
    expect(figures.line24).toBe(1584);
    expect(figures.line26).toBe(1755);
    expect(figures.line34).toBe(1755);
    expect(figures.line36).toBe(1755);
  });

  it("Pub. 587 Deduction Limit: $3,000 of interest and taxes, $800 operating, $200 of $1,600 depreciation", () => {
    const figures = figuresFromLines({
      line7: 0.2,
      // Gross income $6,000 less $2,000 of business expenses not for the home.
      line8: 4000,
      line10b: 10000,
      line11b: 5000,
      indirect: { insurance: 1000, repairsAndMaintenance: 1500, utilities: 1500 },
      line30: 1600,
    });
    expect(figures.line13).toBe(3000);
    expect(figures.line14).toBe(3000);
    expect(figures.line15).toBe(1000);
    expect(figures.line24).toBe(800);
    expect(figures.line27).toBe(800);
    expect(figures.line28).toBe(200);
    expect(figures.line33).toBe(200);
    expect(figures.line36).toBe(4000);
    expect(figures.line44).toBe(1400);
  });

  it("instructions, line 16 example: $15,000 paid, $12,000 deductible, $3,000 on line 16", () => {
    const figures = figuresFromLines({ line7: 0.1, line8: 50000, line10b: 12000, line16b: 3000 });
    expect(figures.line13).toBe(1200);
    expect(figures.line23b).toBe(3000);
    expect(figures.line24).toBe(300);
  });
});

/* An owner with the standard deduction: a 10% office. */
const owner: HomeOfficeAnswers = {
  businessSquareFeet: 200,
  homeSquareFeet: 2000,
  allGrossIncomeFromHome: true,
  ownsHome: true,
  mortgageInterest: 12000,
  realEstateTaxes: 3000,
  indirect: { utilities: 2000 },
  homeDepreciation: {
    basisOrValue: 250000,
    landValue: 50000,
    firstUsedYear: 2021,
    firstUsedMonth: 1,
  },
};

describe("Form 8829 for an owner who takes the standard deduction", () => {
  it("puts the mortgage interest and taxes on lines 16 and 17, column (b), and lines 9–14 stay blank", () => {
    const figures = form8829Figures(owner, 40000);
    expect(figures.line9b).toBeUndefined();
    expect(figures.line10b).toBeUndefined();
    expect(figures.line12b).toBeUndefined();
    expect(figures.line14).toBeUndefined();
    expect(figures.line16b).toBe(12000);
    expect(figures.line17b).toBe(3000);
    expect(figures.line23b).toBe(17000);
    expect(figures.line24).toBe(1700);
    // 200,000 × 10% × 2.564% = 512.80.
    expect(figures.line30).toBe(513);
    expect(figures.line36).toBe(2213);
    expect(figures.line43).toBe(0);
    expect(figures.line44).toBe(0);
  });

  it("an owner with no mortgage leaves line 16 blank", () => {
    const figures = form8829Figures({ ...owner, mortgageInterest: 0 }, 40000);
    expect(figures.line16b).toBeUndefined();
    expect(figures.line23b).toBe(5000);
  });

  it("carries over the operating expenses and the depreciation above the limit", () => {
    const figures = form8829Figures(
      { ...owner, operatingExpenseCarryover: 400, casualtyAndDepreciationCarryover: 300 },
      1000,
    );
    expect(figures.line26).toBe(2100);
    expect(figures.line27).toBe(1000);
    expect(figures.line28).toBe(0);
    expect(figures.line33).toBe(0);
    expect(figures.line43).toBe(1100);
    expect(figures.line44).toBe(813);
    expect(figures.line36).toBe(1000);
  });
});

describe("Form 8829, a casualty loss of the home (standard deduction, no disaster)", () => {
  const casualty: HomeOfficeAnswers = {
    ...owner,
    casualty: { direct: 1000, indirect: 20000, federallyDeclaredDisaster: false },
  };

  it("line 29 is the direct loss plus the indirect loss at line 7, and line 35 takes it out of line 36", () => {
    const figures = form8829Figures(casualty, 40000);
    expect(figures.line9a).toBeUndefined();
    expect(figures.line29).toBe(3000);
    expect(figures.line32).toBe(3513);
    expect(figures.line33).toBe(3513);
    expect(figures.line35).toBe(3000);
    expect(figures.line36).toBe(figures.line34 - 3000);
  });

  it("the limit takes the casualty loss before the depreciation", () => {
    // Line 15 is 2,500; operating 1,700; line 28 is 800.
    const figures = form8829Figures(casualty, 2500);
    expect(figures.line28).toBe(800);
    expect(figures.line33).toBe(800);
    expect(figures.line35).toBe(800);
    expect(figures.line36).toBe(1700);
    expect(figures.line44).toBe(2713);
  });

  it("a disaster loss is a gap (line 9 and the worksheet version of Form 4684)", () => {
    const disaster = {
      ...casualty,
      casualty: { indirect: 20000, federallyDeclaredDisaster: true },
    };
    expect(homeOfficeActualGap(disaster)).toBe(DISASTER_CASUALTY_GAP);
  });

  it("waits while the disaster answer is open", () => {
    expect(homeOfficeActualOpen({ ...casualty, casualty: { indirect: 20000 } })).toBe(true);
  });
});

describe("Form 8829 limits", () => {
  const cases = [0, 500, 1700, 2200, 2213, 5000, 40000];
  it.each(cases)("line 8 of %i: each limit holds and the lines add up", (line8) => {
    const figures = form8829Figures(
      { ...owner, casualtyAndDepreciationCarryover: 900, operatingExpenseCarryover: 250 },
      line8,
    );
    expect(figures.line27).toBeLessThanOrEqual(figures.line15);
    expect(figures.line27).toBeLessThanOrEqual(figures.line26);
    expect(figures.line33).toBeLessThanOrEqual(figures.line28);
    expect(figures.line36 + (figures.line35 ?? 0)).toBe(figures.line34);
    expect(figures.line27 + figures.line43).toBe(figures.line26);
    expect(figures.line33 + figures.line44).toBe(figures.line32);
    expect(figures.line36).toBeLessThanOrEqual(Math.max(line8, 0));
  });

  it("a loss on line 8 allows nothing and carries everything over", () => {
    const figures = form8829Figures(owner, -3000);
    expect(figures.line15).toBe(0);
    expect(figures.line36).toBe(0);
    expect(figures.line43).toBe(1700);
    expect(figures.line44).toBe(513);
  });
});

describe("Form 8829 answers and gaps", () => {
  it("an owner waits for the mortgage interest, the real estate taxes and Part III", () => {
    expect(homeOfficeActualOpen(owner)).toBe(false);
    expect(homeOfficeActualOpen({ ...owner, mortgageInterest: undefined })).toBe(true);
    expect(homeOfficeActualOpen({ ...owner, realEstateTaxes: undefined })).toBe(true);
    expect(homeOfficeActualOpen({ ...owner, homeDepreciation: undefined })).toBe(true);
  });

  it("an owner with homeDepreciation: null leaves Part III blank and does not wait", () => {
    const noDep: HomeOfficeAnswers = { ...owner, homeDepreciation: null };
    expect(homeOfficeActualOpen(noDep)).toBe(false);
    expect(homeOfficeActualGap(noDep)).toBeUndefined();
    const figures = form8829Figures(noDep, 40000);
    expect(figures.partIII).toBeUndefined();
    expect(figures.line30).toBeUndefined();
    expect(figures.line32).toBe(0);
    expect(figures.line36).toBe(1700);
  });

  it("a renter does not need the owner's answers", () => {
    const renter: HomeOfficeAnswers = { ...owner, ownsHome: false, homeDepreciation: undefined };
    expect(homeOfficeActualOpen({ ...renter, mortgageInterest: undefined })).toBe(false);
    expect(form8829Figures(renter, 40000).line16b).toBeUndefined();
    expect(form8829Figures(renter, 40000).partIII).toBeUndefined();
  });

  it("the deduction choice's hold: waits, or the itemizer's gap", () => {
    expect(homeOfficeActualWaits({ ...owner, deductionChoiceHold: { kind: "waits" } })).toBe(true);
    const gap = { ...owner, deductionChoiceHold: { kind: "gap" as const, reason: "itemizes" } };
    expect(homeOfficeActualGap(gap)).toBe("itemizes");
  });

  it("a daycare area partly used exclusively is a gap", () => {
    const office = { ...owner, daycare: { hoursUsed: 2000, someAreaUsedExclusively: true } };
    expect(homeOfficeActualGap(office)).toBe(SPECIAL_DAYCARE_GAP);
  });
});
