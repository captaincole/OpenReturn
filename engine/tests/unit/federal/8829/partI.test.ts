/* Source: Pub. 587 (2025), Business Percentage and Daycare Facility; 2025 Instructions for Form 8829, lines 4 and 5. */

import { describe, expect, it } from "vitest";
import type { HomeOfficeAnswers } from "../../../../src/facts/index.js";
import {
  businessPercentage,
  businessUsePercentage,
  daycareDecimal,
  daycareHoursAvailable,
  decimalDigits,
  percentText,
} from "../../../../src/federal/8829/partI.js";

/* Rene's basement: 1,600 of 3,200 square feet, 12 hours a day, 5 days a week, 50 weeks. */
const rene: HomeOfficeAnswers = {
  businessSquareFeet: 1600,
  homeSquareFeet: 3200,
  daycare: { hoursUsed: 12 * 5 * 50 },
};

describe("Form 8829 Part I", () => {
  it("Pub. 587 Business Percentage, Example 1: 240 of 1,200 square feet is 20%", () => {
    const office: HomeOfficeAnswers = { businessSquareFeet: 240, homeSquareFeet: 1200 };
    expect(businessPercentage(office)).toBe(0.2);
    expect(businessUsePercentage(office)).toBe(0.2);
    expect(percentText(0.2)).toBe("20.00");
  });

  it("Pub. 587 Daycare Facility, Example 1: 34.25% of the time, 17.12% for indirect expenses", () => {
    expect(businessPercentage(rene)).toBe(0.5);
    expect(daycareHoursAvailable(rene.daycare!)).toBe(8760);
    expect(daycareDecimal(rene.daycare!)).toBe(0.3425);
    expect(decimalDigits(daycareDecimal(rene.daycare!))).toBe("3425");
    // DECISIONS.md 8829-1: the unrounded 3,000 / 8,760, not the printed 0.3425 (17.13%).
    expect(businessUsePercentage(rene)).toBe(0.1712);
    expect(percentText(businessUsePercentage(rene)!)).toBe("17.12");
  });

  it("Pub. 587 Daycare Facility, Example 2: a nap room makes 60% of the home, 20.55%", () => {
    const withNapRoom = { ...rene, businessSquareFeet: 1920 };
    expect(businessPercentage(withNapRoom)).toBe(0.6);
    expect(businessUsePercentage(withNapRoom)).toBe(0.2055);
  });

  it("Pub. 587 Daycare Facility, Example 3: stopped June 24, 1,500 of 4,200 hours", () => {
    const stopped: HomeOfficeAnswers = {
      ...rene,
      daycare: { hoursUsed: 12 * 5 * 25, daysAvailable: 175 },
    };
    expect(daycareHoursAvailable(stopped.daycare!)).toBe(4200);
    expect(daycareDecimal(stopped.daycare!)).toBe(0.3571);
    expect(businessUsePercentage(stopped)).toBe(0.1786);
  });

  it("Instructions, line 4 example: 3,000 weekday hours and 400 Saturday hours", () => {
    const daycare = { hoursUsed: 12 * 250 + 8 * 50 };
    expect(daycare.hoursUsed).toBe(3400);
    expect(daycareDecimal(daycare)).toBe(0.3881);
  });

  it("line 7 is never more than line 3", () => {
    const office: HomeOfficeAnswers = {
      businessSquareFeet: 1000,
      homeSquareFeet: 1000,
      daycare: { hoursUsed: 8759 },
    };
    expect(businessUsePercentage(office)!).toBeLessThanOrEqual(businessPercentage(office)!);
  });

  it("prints a small share with its leading zeros", () => {
    expect(decimalDigits(0.0525)).toBe("0525");
    expect(percentText(0.0805)).toBe("8.05");
  });
});
