/*
 * Form 1118's published examples with numbers, each test named by its
 * source block. The instructions' examples use a currency "u" worth $1; its
 * code "UUU" is no real currency, so column 8(b) of Schedule C is a gap there.
 */

import { describe, expect, it } from "vitest";
import type {
  Form1118ScheduleCRow,
  Form1118ScheduleEDistribution,
  Form1118ScheduleETier,
} from "../../../../src/facts/index.js";
import { scheduleCLine, scheduleELines } from "../../../../src/federal/1118/deemedPaid.js";
import { decimalText, limitationFraction } from "../../../../src/federal/1118/lines.js";
import { scheduleALine } from "../../../../src/federal/1118/scheduleA.js";
import { scheduleGLines } from "../../../../src/federal/1118/scheduleB.js";

const corporation = (name: string, identifyingNumber: string, country = "OC") => ({
  name,
  identifyingNumber,
  taxYearEnd: "202512",
  country,
  currency: "UUU",
});

const cLine = (
  id: string,
  group: string,
  netIncome: number,
  eligibleTaxes: number,
  inclusion: number,
): Form1118ScheduleCRow => ({
  ...corporation("CFC", id),
  subpartFGroup: group,
  netIncome,
  eligibleTaxes,
  inclusion,
});

describe("Schedule C, Example 1 (irs-1118-inst-2025::sec::column-entry-3::b01 to ::column-entry-5::b01)", () => {
  it.each([
    ["QBU1 income group 1", cLine("100000", "DIRRA", 1_000_000, 50_000, 800_000), 40_000],
    ["QBU1 income group 2", cLine("100000", "DIRRA", 1_000_000, 200_000, 800_000), 160_000],
    ["QBU2 income group", cLine("100000", "DIRRA", 2_400_000, 240_000, 1_920_000), 192_000],
  ])("%s: column 9 is 0.800, column 10 the tax deemed paid", (_, row, deemedPaid) => {
    const { row: cells } = scheduleCLine(row);
    expect(cells["9"]).toBe("0.800");
    expect(cells["10"]).toBe(deemedPaid);
    expect(cells["8a"]).toBe(row.inclusion);
    expect(cells["8b"]).toMatchObject({ unsupported: true });
  });
});

describe("Schedule C, Example 2 (::column-entry-6::b01 to ::column-entry-7::b02)", () => {
  it.each([
    ["CFC1 income group 1", cLine("100011", "DIRRA", 1_000_000, 50_000, 800_000), 40_000],
    ["CFC1 income group 2", cLine("100011", "DIRRA", 2_400_000, 240_000, 1_920_000), 192_000],
    ["CFC2 income group", cLine("100012", "NGCT", 1_800_000, 450_000, 1_440_000), 360_000],
  ])("%s", (_, row, deemedPaid) => {
    expect(scheduleCLine(row).row["10"]).toBe(deemedPaid);
  });

  it("a U.S. dollar functional currency needs no rate in column 8(b)", () => {
    const row = { ...cLine("100011", "DIRRA", 1_000_000, 50_000, 800_000), currency: "USD" };
    expect(scheduleCLine(row).row["8b"]).toBe(800_000);
  });
});

const distribution = (
  id: string,
  group: string,
  account: string,
  values: Pick<Form1118ScheduleEDistribution, "groupPtep" | "groupTaxes" | "distribution"> &
    Partial<Form1118ScheduleEDistribution>,
): Form1118ScheduleEDistribution => ({
  ...corporation("CFC1", id, "BC"),
  ptepGroup: group,
  annualAccount: account,
  ...values,
});

const tier = (
  distributor: string,
  group: string,
  groupPtep: number,
  groupTaxes: number,
  distributed: number,
): Form1118ScheduleETier => ({
  distributor: { name: "CFC", identifyingNumber: distributor, taxYearEnd: "202512", country: "OC" },
  recipient: { name: "CFC1", identifyingNumber: "10041", taxYearEnd: "202512", country: "BC" },
  currency: "UUU",
  ptepGroup: group,
  annualAccount: "2017",
  groupPtep,
  groupTaxes,
  distributed,
});

describe("Schedule E, Example 1 (::part-ii-tax-deemed-paid-by-first-and::b07 to ::column-entry-9::b01)", () => {
  const lines = scheduleELines({
    distributions: [
      distribution("10041", "965a", "2017", {
        groupPtep: 160,
        groupTaxes: 40,
        distribution: 160,
        section965gDeemedPaid: 24,
      }),
    ],
    tiers: [tier("10042", "965a", 100, 0, 100), tier("10043", "965a", 100, 0, 100)],
  });

  it("Part I: column 10 is 1.000, column 11 is $40, column 12 the $24 disallowed", () => {
    expect(lines.partI[0]).toMatchObject({ "10": "1.000", "11": 40, "12": 24 });
  });

  it("Part II: each lower tier distributes 100u with no taxes", () => {
    for (const row of lines.partII) expect(row).toMatchObject({ "13": "1.000", "14": 0 });
  });

  it("Schedule G, line F: the column 12 and 15 totals (::schedule-g::b02)", () => {
    expect(scheduleGLines(undefined, lines.totals).F).toBe(24);
  });
});

describe("Schedule E, Example 2 (::column-entry-9::b01 to ::column-entry-12::b01)", () => {
  const lines = scheduleELines({
    distributions: [
      distribution("20041", "965a", "2017", {
        groupPtep: 40,
        groupTaxes: 10,
        distribution: 40,
        section965gDeemedPaid: 6,
      }),
    ],
    tiers: [tier("20042", "965a", 80, 20, 40), tier("20043", "965a", 100, 0, 50)],
  });

  it("Part I: the $10 deemed paid", () => {
    expect(lines.partI[0]).toMatchObject({ "10": "1.000", "11": 10, "12": 6 });
  });

  it("Part II: CFC2 to CFC1 is 0.500 and $10; CFC3 to CFC2 is 0.500 and $0", () => {
    expect(lines.partII[0]).toMatchObject({ "13": "0.500", "14": 10 });
    expect(lines.partII[1]).toMatchObject({ "13": "0.500", "14": 0 });
  });
});

describe("Schedule E, Example 3 (::column-entry-12::b04 to ::column-entry-16::b01)", () => {
  it("general category: Part I $95; Part II $50 and $0", () => {
    const lines = scheduleELines({
      distributions: [
        distribution("10041", "951a1A", "2016", {
          groupPtep: 405,
          groupTaxes: 95,
          distribution: 405,
        }),
      ],
      tiers: [tier("10042", "951a1A", 900, 100, 450), tier("10043", "951a1A", 1000, 0, 500)],
    });
    expect(lines.partI[0]).toMatchObject({ "10": "1.000", "11": 95 });
    expect(lines.partII.map((row) => [row["13"], row["14"]])).toEqual([
      ["0.500", 50],
      ["0.500", 0],
    ]);
    expect(lines.totals.cols_11_through_16).toBe(95);
  });

  it("section 951A category: Part I $25; Part II 1.000 and $0", () => {
    const lines = scheduleELines({
      distributions: [
        distribution("10041", "951A", "2018", {
          groupPtep: 225,
          groupTaxes: 25,
          distribution: 225,
        }),
      ],
      tiers: [tier("10042", "951A", 250, 0, 250)],
    });
    expect(lines.partI[0]).toMatchObject({ "10": "1.000", "11": 25 });
    expect(lines.partII[0]).toMatchObject({ "13": "1.000", "14": 0 });
  });
});

describe("Part II line 9 (irs-1118-inst-2025::sec::line-9::b01)", () => {
  it("line 8c of $100,000: the fraction has 6 decimal places", () => {
    const fraction = limitationFraction(25_000, 100_000);
    expect(fraction).toEqual({ value: 0.25, places: 6 });
    expect(decimalText(fraction.value, fraction.places)).toBe("0.250000");
  });
});

describe("Schedule A, the country-by-country example (::special-cases-for-columns-1-and-2::b01)", () => {
  it("services of $10 in country XX and $15 in YY: two lines, column 8", () => {
    const xx = scheduleALine(
      { identifyingNumber: "1000016", country: "XX", services: 10 },
      undefined,
    );
    const yy = scheduleALine(
      { identifyingNumber: "1000016", country: "YY", services: 15 },
      undefined,
    );
    expect([xx["8"], xx["12"], xx["17"]]).toEqual([10, 10, 10]);
    expect([yy["8"], yy["12"], yy["17"]]).toEqual([15, 15, 15]);
  });
});
