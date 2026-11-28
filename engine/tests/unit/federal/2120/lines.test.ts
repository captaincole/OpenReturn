/*
 * Form 2120's support test and rows. The published examples are Pub 501's
 * three Multiple Support Agreement examples
 * (irs-pub-501-2025::sec::multiple-support-agreement::b01 to b03), with the
 * shares as amounts of a total of 100. The rest are limit tests.
 */

import { describe, expect, it } from "vitest";
import type { MultipleSupportFactValue } from "../../../../src/facts/index.js";
import {
  FORM_ROWS,
  addressText,
  multipleSupportTest,
  pagesOf,
  paidOverHalf,
  paidOverTenPercent,
  supportRows,
} from "../../../../src/federal/2120/lines.js";

const person = (firstName: string, supportPaid: number, signedStatement?: boolean) => ({
  firstName,
  lastName: "Example",
  supportPaid,
  ssn: "400-00-0001",
  address: { line1: "1 Main Street", city: "Springfield", state: "IL", zip: "62701" },
  signedStatement,
});

describe("Pub 501 Multiple Support Agreement examples", () => {
  it("Example 1: you 45%, Sam 35%, Bobbi and Dani 10% each: you can claim; only Sam is listed", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 45,
      otherSupportPaid: [35, 10, 10],
    });
    expect(test).toEqual({ meets: true, listed: [0] });
  });

  it("Example 1, the other way: Sam (35%) claims and lists you (45%)", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 35,
      otherSupportPaid: [45, 10, 10],
    });
    expect(test).toEqual({ meets: true, listed: [0] });
  });

  it("Example 2: you and your sibling 20% each, two unrelated persons 60%: no one can claim", () => {
    // The two unrelated persons are not eligible: they are in the total only.
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 20,
      otherSupportPaid: [20],
    });
    expect(test.meets).toBe(false);
  });

  it("Example 3: own social security 25%, you 40%, a relative 24%, a friend 11% (not eligible): you list the relative", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 40,
      otherSupportPaid: [24],
    });
    expect(test).toEqual({ meets: true, listed: [0] });
  });

  it("Example 3, the other way: the relative (24%) claims and lists you (40%)", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 24,
      otherSupportPaid: [40],
    });
    expect(test).toEqual({ meets: true, listed: [0] });
  });
});

describe("Treasury regulation examples (26 CFR 1.152-3(b))", () => {
  it("Example 1: A 30%, B 20%, C 29%, D 21%: A claims and lists B, C and D", () => {
    // cfr-26-2025::sec::s1.152-3::b-ex1
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 30,
      otherSupportPaid: [20, 29, 21],
    });
    expect(test).toEqual({ meets: true, listed: [0, 1, 2] });
  });

  it("Example 2: S 40% claims; B 14% is listed, D 10% is not, N 11% is no member", () => {
    // cfr-26-2025::sec::s1.152-3::b-ex2 and ::b-ex2-p2; N and social security are in the total only.
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 40,
      otherSupportPaid: [14, 10],
    });
    expect(test).toEqual({ meets: true, listed: [0] });
  });
});

describe("the edges of over 10% and over half", () => {
  it("exactly 10% is not over 10%; a cent more is", () => {
    expect(paidOverTenPercent(2400, 24000)).toBe(false);
    expect(paidOverTenPercent(2400.01, 24000)).toBe(true);
  });

  it("exactly half is not over half; a cent more is", () => {
    expect(paidOverHalf(12000, 24000)).toBe(false);
    expect(paidOverHalf(12000.01, 24000)).toBe(true);
  });

  it("the taxpayer at exactly 10% fails condition 2", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 10,
      otherSupportPaid: [45],
    });
    expect(test).toEqual({
      meets: false,
      reason: "the taxpayer did not pay over 10% of the support",
    });
  });

  it("the taxpayer over half: the usual support test, not this form", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 51,
      otherSupportPaid: [20],
    });
    expect(test.meets).toBe(false);
  });

  it("another person over half alone: condition 3 fails", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 20,
      otherSupportPaid: [60],
    });
    expect(test).toEqual({
      meets: false,
      reason: "another eligible person alone paid over half of the support",
    });
  });

  it("together exactly half: condition 1 fails", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 30,
      otherSupportPaid: [20],
    });
    expect(test.meets).toBe(false);
  });

  it("amounts that add to more than the total are refused", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 40,
      otherSupportPaid: [70],
    });
    expect(test).toEqual({
      meets: false,
      reason: "the amounts paid add to more than the total support",
    });
  });

  it("other eligible persons at 10% or less are in the total but not listed", () => {
    const test = multipleSupportTest({
      totalSupport: 100,
      supportYouPaid: 45,
      otherSupportPaid: [10, 10, 10],
    });
    expect(test).toEqual({ meets: true, listed: [] });
  });
});

describe("the rows", () => {
  const support = (others: MultipleSupportFactValue["otherEligiblePersons"]) => ({
    totalSupport: 100,
    supportYouPaid: 30,
    otherEligiblePersons: others,
  });

  it("lists the persons over 10% in the order recorded, with name, SSN and address", () => {
    const found = supportRows("Ana", support([person("Bea", 5), person("Cy", 25, true)]));
    expect(found).toEqual({
      rows: [
        { name: "Cy Example", ssn: "400000001", address: "1 Main Street, Springfield, IL 62701" },
      ],
      waits: false,
    });
  });

  it("five persons over 10%: all five rows, and a second copy takes the fifth", () => {
    const five = [12, 12, 12, 12, 12].map((paid, index) => person(`P${index}`, paid, true));
    const found = supportRows("Ana", {
      totalSupport: 100,
      supportYouPaid: 11,
      otherEligiblePersons: five,
    });
    expect(FORM_ROWS).toBe(4);
    expect(found.gap).toBeUndefined();
    expect(found.rows?.map((entry) => entry.name)).toEqual([
      "P0 Example",
      "P1 Example",
      "P2 Example",
      "P3 Example",
      "P4 Example",
    ]);
    const copy = {
      dependentKey: "d",
      factKey: "f",
      qualifyingRelativeName: "Ana",
      calendarYear: "2025",
      rows: found.rows,
    };
    const pages = pagesOf(copy);
    expect(pages.map((page) => page.rows?.length)).toEqual([4, 1]);
    expect(pages[1]?.rows?.[0]?.name).toBe("P4 Example");
    expect(pages[1]?.qualifyingRelativeName).toBe("Ana");
  });

  it("a copy with four rows or fewer, or no rows yet, stays one copy", () => {
    const copy = {
      dependentKey: "d",
      factKey: "f",
      qualifyingRelativeName: "Ana",
      calendarYear: "2025",
      rows: undefined,
    };
    expect(pagesOf(copy)).toEqual([copy]);
    const four = { ...copy, rows: supportRows("Ana", support([person("Cy", 25, true)])).rows };
    expect(pagesOf(four)).toEqual([four]);
  });

  it("a listed person who did not sign is a gap (condition 5)", () => {
    const found = supportRows("Ana", support([person("Cy", 25, false)]));
    expect(found.gap).toContain("gave no signed statement");
  });

  it("a listed person with the statement or the SSN missing waits", () => {
    expect(supportRows("Ana", support([person("Cy", 25)])).waits).toBe(true);
    const noSsn = { ...person("Cy", 25, true), ssn: undefined };
    expect(supportRows("Ana", support([noSsn])).waits).toBe(true);
  });

  it("a person not listed needs no SSN, address or statement", () => {
    const pell = { firstName: "Pell", lastName: "Example", supportPaid: 5 };
    expect(supportRows("Ana", support([pell, person("Cy", 25, true)])).waits).toBe(false);
  });

  it("an address prints on one line, with the second line after the street", () => {
    expect(
      addressText({
        line1: "77 Larkspur Way",
        line2: "Apt 4",
        city: "Boise",
        state: "ID",
        zip: "83702",
      }),
    ).toBe("77 Larkspur Way, Apt 4, Boise, ID 83702");
  });
});
