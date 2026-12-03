/*
 * Condition 4 of Form 2120: the other dependency tests of a qualifying
 * relative (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01), as
 * far as the dependent fact answers them.
 */

import { describe, expect, it } from "vitest";
import {
  QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT,
  isQualifyingRelativeRelationship,
  livedWithTaxpayerAllYear,
  monthsAliveIn,
  type Claimant,
  type DependentFactValue,
} from "../../../../src/facts/index.js";
import { otherDependencyTests as testsFor } from "../../../../src/federal/2120/relativeTests.js";

const filer: Claimant = { joint: false, dob: "01/01/1975", ssn: "400-00-2120" };
const otherDependencyTests = (dependent: DependentFactValue, name: string) =>
  testsFor(dependent, name, filer);

const mother: DependentFactValue = {
  firstName: "Ilsa",
  lastName: "Example",
  relationship: "Mother",
  dob: "04/12/1947",
  monthsLivedWithYou: 0,
  grossIncome: 2400,
};

describe("the other dependency tests", () => {
  it("a mother under the gross income limit passes, living elsewhere", () => {
    expect(otherDependencyTests(mother, "Ilsa")).toEqual({ result: "pass" });
  });

  it("gross income: $5,199 passes, $5,200 fails", () => {
    expect(QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT).toBe(5200);
    expect(otherDependencyTests({ ...mother, grossIncome: 5199 }, "Ilsa").result).toBe("pass");
    expect(otherDependencyTests({ ...mother, grossIncome: 5200 }, "Ilsa").result).toBe("fails");
  });

  /*
   * "the gross income of an individual who is permanently and totally disabled
   * at any time during the year doesn't include income for services the
   * individual performs at a sheltered workshop" (irs-pub-501-2025::sec::gross-income-test::b02).
   */
  it("a disabled person over the limit waits for the sheltered workshop income", () => {
    const disabled = { ...mother, grossIncome: 8000, permanentlyDisabled: true };
    expect(otherDependencyTests(disabled, "Ilsa").result).toBe("waits");
    const workshop = { ...disabled, shelteredWorkshopIncome: 6000 };
    expect(otherDependencyTests(workshop, "Ilsa").result).toBe("pass");
    const little = { ...disabled, shelteredWorkshopIncome: 1000 };
    expect(otherDependencyTests(little, "Ilsa").result).toBe("fails");
  });

  it("the gross income missing waits", () => {
    expect(otherDependencyTests({ ...mother, grossIncome: undefined }, "Ilsa")).toEqual({
      result: "waits",
    });
  });

  it("a friend must live with the taxpayer all year", () => {
    const friend = { ...mother, relationship: "Friend", monthsLivedWithYou: 12 };
    expect(otherDependencyTests(friend, "Ilsa").result).toBe("pass");
    expect(otherDependencyTests({ ...friend, monthsLivedWithYou: 11 }, "Ilsa").result).toBe(
      "fails",
    );
    expect(otherDependencyTests({ ...friend, monthsLivedWithYou: undefined }, "Ilsa").result).toBe(
      "waits",
    );
  });

  it("a friend who died in June lived all year when the home was theirs until then", () => {
    const friend = {
      ...mother,
      relationship: "Friend",
      dateOfDeath: "06/20/2025",
      monthsLivedWithYou: 6,
    };
    expect(monthsAliveIn(friend, 2025)).toBe(6);
    expect(livedWithTaxpayerAllYear(friend, 2025)).toBe(true);
  });

  it("a qualifying child is not claimed under a multiple support agreement", () => {
    const son = { ...mother, relationship: "Son", dob: "05/01/2015", monthsLivedWithYou: 12 };
    expect(otherDependencyTests(son, "Ilsa").result).toBe("fails");
  });

  it("an adult son who is not a qualifying child by age can be a qualifying relative", () => {
    const son = {
      ...mother,
      relationship: "Son",
      dob: "05/01/1990",
      monthsLivedWithYou: 12,
      fullTimeStudent: false,
      permanentlyDisabled: false,
    };
    expect(otherDependencyTests(son, "Ilsa").result).toBe("pass");
  });

  it("the relatives who need not live with the taxpayer", () => {
    for (const relationship of [
      "Mother",
      "Grandfather",
      "Aunt",
      "Father-in-law",
      "Stepmother",
      "Niece",
    ]) {
      expect(isQualifyingRelativeRelationship(relationship)).toBe(true);
    }
    for (const relationship of ["Cousin", "Friend", "Great aunt"]) {
      expect(isQualifyingRelativeRelationship(relationship)).toBe(false);
    }
  });
});
