/*
 * Form 8838-P's pure rules: the dates of line 1 and the text of line 5. The
 * form and its instructions publish no example with dates, so each test is a
 * stated rule (irs-8838p-form-2025) or an edge of one.
 */

import { describe, expect, it } from "vitest";
import {
  missingSection721cAnswers,
  parseSection721cContribution,
  type Section721cContributionFactValue,
} from "../../../../src/facts/index.js";
import {
  allocationExtension,
  allocationYears,
  gainDeferralExtension,
  lineOne,
  monthsAfter,
  partnershipYearEndYear,
  recognizedGainExtension,
} from "../../../../src/federal/8838-p/lines.js";
import {
  contributionDateText,
  laidOverRows,
  partnershipText,
  propertiesText,
  propertyRows,
} from "../../../../src/federal/8838-p/printed.js";

const date = (year: number, month: number, day: number) => ({ year, month, day });
const DEC_31 = (year: number) => date(year, 12, 31);

const contribution = (value: Partial<Section721cContributionFactValue> = {}) =>
  parseSection721cContribution({
    contributionDate: "2025-03-14",
    properties: [{ description: "Patent", gainDeferralMethod: true }],
    partnershipName: "Partnership LP",
    partnershipYearEnd: "12-31",
    ...value,
  });

describe("Form 8838-P line 1 dates", () => {
  it("line-1a::b01: 96 months after the close of the tax year that includes the contribution", () => {
    expect(gainDeferralExtension(date(2025, 3, 14))).toEqual({
      taxYearEnded: DEC_31(2025),
      assessBy: DEC_31(2033),
    });
  });

  it("line-1a::b01: the allocation runs 72 months after the close of the tax year", () => {
    expect(allocationExtension(date(2025, 3, 14), { month: 12, day: 31 }, 2025)).toEqual({
      taxYearEnded: DEC_31(2025),
      assessBy: DEC_31(2031),
    });
  });

  it("line-1b::b01: 60 months after the close of the tax year that includes the contribution", () => {
    expect(recognizedGainExtension(date(2025, 10, 6))).toEqual({
      taxYearEnded: DEC_31(2025),
      assessBy: DEC_31(2030),
    });
  });

  it("months after a date keep the day, or take a shorter month's last day", () => {
    expect(monthsAfter(DEC_31(2025), 96)).toEqual(DEC_31(2033));
    expect(monthsAfter(date(2025, 1, 31), 1)).toEqual(date(2025, 2, 28));
    expect(monthsAfter(date(2027, 1, 31), 13)).toEqual(date(2028, 2, 29));
  });

  it("the partnership year that includes the contribution ends on its year end, on or after the date", () => {
    expect(partnershipYearEndYear(date(2025, 6, 30), { month: 6, day: 30 })).toBe(2025);
    expect(partnershipYearEndYear(date(2025, 7, 1), { month: 6, day: 30 })).toBe(2026);
    expect(partnershipYearEndYear(date(2025, 12, 31), { month: 12, day: 31 })).toBe(2025);
  });

  it("cfr b-5-ii: the partnership year of the contribution and the two after it", () => {
    expect(allocationYears(date(2024, 9, 1), { month: 6, day: 30 })).toEqual([2025, 2026, 2027]);
    expect(allocationYears(date(2023, 2, 1), { month: 12, day: 31 })).toEqual([2023, 2024, 2025]);
  });

  it("the allocation line is blank in a year in which none of the three partnership years ends", () => {
    expect(allocationExtension(date(2025, 9, 1), { month: 6, day: 30 }, 2025)).toBeUndefined();
    expect(allocationExtension(date(2022, 2, 1), { month: 12, day: 31 }, 2025)).toBeUndefined();
  });
});

describe("Form 8838-P which extensions a year's form holds (how-to-file::b01)", () => {
  it("a gain deferral contribution made this year: line 1a, both parts; line 1b blank", () => {
    const line = lineOne(contribution(), 2025);
    expect(line?.gainDeferral?.assessBy).toEqual(DEC_31(2033));
    expect(line?.allocation?.assessBy).toEqual(DEC_31(2031));
    expect(line?.recognizedGain).toBeUndefined();
  });

  it("a contribution with its gain recognized, made this year within the five-year window: line 1b only", () => {
    const line = lineOne(
      contribution({
        properties: [{ description: "Equipment", gainDeferralMethod: false }],
        withinFivePartnershipYearsOfPriorGainDeferral: true,
      }),
      2025,
    );
    expect(line?.gainDeferral).toBeUndefined();
    expect(line?.allocation).toBeUndefined();
    expect(line?.recognizedGain?.assessBy).toEqual(DEC_31(2030));
  });

  it("cfr b-5-iii: a recognized-gain contribution outside the five-year window files no form", () => {
    const line = lineOne(
      contribution({
        properties: [{ description: "Equipment", gainDeferralMethod: false }],
        withinFivePartnershipYearsOfPriorGainDeferral: false,
      }),
      2025,
    );
    expect(line).toBeUndefined();
  });

  it("a gain deferral contribution of 2023 files in 2025, the third partnership year, with its 2023 date", () => {
    const line = lineOne(contribution({ contributionDate: "2023-05-01" }), 2025);
    expect(line?.gainDeferral).toEqual({ taxYearEnded: DEC_31(2023), assessBy: DEC_31(2031) });
    expect(line?.allocation).toEqual({ taxYearEnded: DEC_31(2025), assessBy: DEC_31(2031) });
  });

  it("a gain deferral contribution of 2022 with a calendar-year partnership files no 2025 form", () => {
    expect(lineOne(contribution({ contributionDate: "2022-05-01" }), 2025)).toBeUndefined();
  });

  it("cfr b-3, b-5-ii: a 2022 contribution to a June 30 partnership files in 2025, its third partnership year", () => {
    // The partnership years end June 30 of 2023, 2024 and 2025: counted by partnership year, not by the transferor's.
    const line = lineOne(
      contribution({ contributionDate: "2022-09-15", partnershipYearEnd: "06-30" }),
      2025,
    );
    expect(line?.gainDeferral).toEqual({ taxYearEnded: DEC_31(2022), assessBy: DEC_31(2030) });
    expect(line?.allocation).toEqual({ taxYearEnded: DEC_31(2025), assessBy: DEC_31(2031) });
    expect(line?.recognizedGain).toBeUndefined();
  });

  it("a contribution with its gain recognized in 2024 files no 2025 form", () => {
    const value = contribution({
      contributionDate: "2024-05-01",
      properties: [{ description: "Equipment", gainDeferralMethod: false }],
      withinFivePartnershipYearsOfPriorGainDeferral: true,
    });
    expect(lineOne(value, 2025)).toBeUndefined();
  });

  it("a contribution after the tax year files no form", () => {
    expect(lineOne(contribution({ contributionDate: "2026-01-02" }), 2025)).toBeUndefined();
  });

  it("this year's contribution before a fiscal partnership year ends: the allocation waits for next year", () => {
    const line = lineOne(
      contribution({ contributionDate: "2025-09-01", partnershipYearEnd: "06-30" }),
      2025,
    );
    expect(line?.gainDeferral?.taxYearEnded).toEqual(DEC_31(2025));
    expect(line?.allocation).toBeUndefined();
  });

  it("DECISION 8838-p-1: a contribution after a June 30 year end prints the allocation on next year's form", () => {
    // The partnership year July 2025 to June 2026 ends within the transferor's 2026 (cfr b-5-ii, b-3).
    const value = contribution({ contributionDate: "2025-08-15", partnershipYearEnd: "06-30" });
    expect(lineOne(value, 2025)?.allocation).toBeUndefined();
    const nextYear = lineOne(value, 2026);
    expect(nextYear?.allocation).toEqual({ taxYearEnded: DEC_31(2026), assessBy: DEC_31(2032) });
    expect(nextYear?.gainDeferral).toEqual({ taxYearEnded: DEC_31(2025), assessBy: DEC_31(2033) });
  });

  it("a mixed contribution within the five-year window holds line 1a and line 1b", () => {
    const line = lineOne(
      contribution({
        properties: [
          { description: "Patent", gainDeferralMethod: true },
          { description: "Equipment", gainDeferralMethod: false },
        ],
        withinFivePartnershipYearsOfPriorGainDeferral: true,
      }),
      2025,
    );
    expect(line?.gainDeferral).toBeDefined();
    expect(line?.allocation).toBeDefined();
    expect(line?.recognizedGain).toBeDefined();
  });

  it("cfr b-5-iii: an initial mixed contribution outside the five-year window holds line 1a only", () => {
    const line = lineOne(
      contribution({
        properties: [
          { description: "Patent", gainDeferralMethod: true },
          { description: "Equipment", gainDeferralMethod: false },
        ],
        withinFivePartnershipYearsOfPriorGainDeferral: false,
      }),
      2025,
    );
    expect(line?.gainDeferral).toBeDefined();
    expect(line?.allocation).toBeDefined();
    expect(line?.recognizedGain).toBeUndefined();
  });
});

describe("Form 8838-P line 5 text", () => {
  it("line 5a prints the date as MM/DD/YYYY", () => {
    expect(contributionDateText(date(2025, 3, 4))).toBe("03/04/2025");
  });

  it("line-5::b01: each property says whether the gain deferral method is applied", () => {
    const value = contribution({
      properties: [
        { description: "Patent", gainDeferralMethod: true },
        { description: "Equipment", gainDeferralMethod: false },
      ],
    });
    expect(propertiesText(value)).toBe(
      "Patent (gain deferral method applied); Equipment (gain deferral method not applied)",
    );
  });

  it("line 5b's text fills the first row, then the second; more is an overflow", () => {
    expect(laidOverRows("aa bb cc", [5, 5])).toEqual({ kind: "rows", rows: ["aa bb", "cc"] });
    expect(laidOverRows("aa bb cc dd ee", [5, 5])).toEqual({ kind: "overflow", rowsNeeded: 3 });
    const long = contribution({
      properties: [{ description: "word ".repeat(60), gainDeferralMethod: true }],
    });
    expect(propertyRows(long).kind).toBe("overflow");
  });

  it("line-5c::b01: the partnership, its number, then each upper- and lower-tier partnership", () => {
    const value = contribution({
      partnershipIdentifyingNumber: "00-0000001",
      tieredPartnerships: [
        { tier: "upper", name: "Upper LP", identifyingNumber: "00-0000002" },
        { tier: "lower", name: "Lower KG" },
      ],
    });
    expect(partnershipText(value)).toBe(
      "Partnership LP, 00-0000001; upper-tier partnership Upper LP, 00-0000002; lower-tier partnership Lower KG",
    );
  });

  it('line 5c without an identifying number prints the name alone ("if any")', () => {
    expect(partnershipText(contribution())).toBe("Partnership LP");
  });
});

describe("Form 8838-P contribution answers", () => {
  it("every answer the form needs is listed when missing", () => {
    expect(missingSection721cAnswers(parseSection721cContribution({}))).toEqual([
      "contributionDate",
      "properties",
      "partnershipName",
    ]);
  });

  it("the partnership's year end is needed only with the gain deferral method", () => {
    const deferral = contribution({ partnershipYearEnd: undefined });
    expect(missingSection721cAnswers(deferral)).toEqual(["partnershipYearEnd"]);
    const recognized = contribution({
      partnershipYearEnd: undefined,
      properties: [{ description: "Equipment", gainDeferralMethod: false }],
      withinFivePartnershipYearsOfPriorGainDeferral: true,
    });
    expect(missingSection721cAnswers(recognized)).toEqual([]);
  });

  it("the five-year lookback answer is needed whenever a property does not apply the gain deferral method", () => {
    const recognizedMissing = contribution({
      partnershipYearEnd: undefined,
      properties: [{ description: "Equipment", gainDeferralMethod: false }],
    });
    expect(missingSection721cAnswers(recognizedMissing)).toEqual([
      "withinFivePartnershipYearsOfPriorGainDeferral",
    ]);
    const mixedMissing = contribution({
      properties: [
        { description: "Patent", gainDeferralMethod: true },
        { description: "Equipment", gainDeferralMethod: false },
      ],
    });
    expect(missingSection721cAnswers(mixedMissing)).toEqual([
      "withinFivePartnershipYearsOfPriorGainDeferral",
    ]);
    const mixedAnswered = contribution({
      properties: [
        { description: "Patent", gainDeferralMethod: true },
        { description: "Equipment", gainDeferralMethod: false },
      ],
      withinFivePartnershipYearsOfPriorGainDeferral: false,
    });
    expect(missingSection721cAnswers(mixedAnswered)).toEqual([]);
  });

  it("a date that is not on the calendar is not an answer", () => {
    expect(contribution({ contributionDate: "2025-02-30" }).contributionDate).toBeUndefined();
    expect(contribution({ partnershipYearEnd: "02-29" }).partnershipYearEnd).toBeUndefined();
    expect(contribution({ contributionDate: "2024-02-29" }).contributionDate).toEqual(
      date(2024, 2, 29),
    );
  });
});
