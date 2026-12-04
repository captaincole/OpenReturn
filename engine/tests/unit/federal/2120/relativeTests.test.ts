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
  usCitizenOrResident: true,
  filedJointReturn: false,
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
    const friend = {
      ...mother,
      relationship: "Friend",
      monthsLivedWithYou: 12,
      relationshipViolatesLocalLaw: false,
    };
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
      relationshipViolatesLocalLaw: false,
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

/*
 * 2120-F2: section 152(d)(2) names "(E) A son or daughter of a brother or
 * sister", "(C) The father or mother, or an ancestor of either", and in (H)
 * "an individual (other than an individual who at any time during the taxable
 * year was the spouse ... of the taxpayer)" (usc-26-2025::sec::s152::d-2).
 */
describe("the relationship test of a qualifying relative", () => {
  const away = { ...mother, monthsLivedWithYou: 0 };

  it("a grandniece or great nephew who lived elsewhere is no qualifying relative", () => {
    for (const relationship of ["Grandniece", "Grandnephew", "Great niece", "Great-nephew"]) {
      expect(isQualifyingRelativeRelationship(relationship)).toBe(false);
      expect(otherDependencyTests({ ...away, relationship }, "Ilsa").result).toBe("fails");
    }
  });

  it("an ancestor or descendant at any remove is one", () => {
    for (const relationship of ["Great-great-grandmother", "Great great grandson", "Grandchild"]) {
      expect(isQualifyingRelativeRelationship(relationship)).toBe(true);
    }
  });

  it("a spouse is never one, even after a year in the household", () => {
    const spouse = { ...mother, relationship: "Spouse", monthsLivedWithYou: 12 };
    expect(otherDependencyTests(spouse, "Ilsa").result).toBe("fails");
  });
});

/*
 * 2120-F4: condition 4 is "The other dependency tests are met"
 * (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01): section
 * 152(b)(1) to (3), (d)(1)(D) and (f)(3) (usc-26-2025::sec::s152::b-1 to b-3,
 * ::d-1, ::f-3).
 */
describe("the rest of condition 4", () => {
  const reasonOf = (dependent: DependentFactValue, claimable = false) => {
    const found = testsFor(dependent, "Ilsa", filer, claimable);
    return found.result === "fails" ? found.reason : found.result;
  };

  it("a married parent who filed a joint return fails; the answer missing waits", () => {
    expect(reasonOf({ ...mother, filedJointReturn: true })).toContain("joint return");
    expect(reasonOf({ ...mother, filedJointReturn: undefined })).toBe("waits");
  });

  it("a parent living outside the U.S., Canada and Mexico fails; one in Mexico passes", () => {
    const abroad = { ...mother, usCitizenOrResident: false };
    expect(reasonOf({ ...abroad, residentOfCanadaOrMexico: false })).toContain("Canada or Mexico");
    expect(reasonOf({ ...abroad, residentOfCanadaOrMexico: true })).toBe("pass");
    expect(reasonOf(abroad)).toBe("waits");
  });

  it("a taxpayer who can be claimed as a dependent claims no one", () => {
    expect(reasonOf(mother, true)).toContain("can claim no one");
  });

  it("a friend whose relationship violates local law is no household member", () => {
    const friend = { ...mother, relationship: "Friend", monthsLivedWithYou: 12 };
    expect(reasonOf({ ...friend, relationshipViolatesLocalLaw: true })).toContain("local law");
    expect(reasonOf(friend)).toBe("waits");
  });

  it("a nephew of 15 who lived with his mother is her qualifying child when she is a taxpayer", () => {
    const nephew = {
      ...mother,
      relationship: "Nephew",
      dob: "03/03/2010",
      monthsLivedWithYou: 0,
      form8332Release: false,
    };
    expect(reasonOf({ ...nephew, qualifyingChildOfAnotherTaxpayer: true })).toContain(
      "another taxpayer",
    );
    expect(reasonOf({ ...nephew, qualifyingChildOfAnotherTaxpayer: false })).toBe("pass");
  });
});
