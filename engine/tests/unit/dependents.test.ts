/*
 * Sources: irs-1040s8-inst-2025, "Credits for Qualifying Children" and "Credit for
 * Other Dependents (ODC)"; irs-1040-inst-2025, Definitions and Special Rules (a
 * child born in the year; children of divorced or separated parents).
 */

import { describe, expect, it } from "vitest";
import {
  FILER_ITIN_KEYS,
  ageAtYearEnd,
  claimantMissingKeys,
  dependentCredit,
  getClaimedDependentFacts,
  getDependentFacts,
  isClaimedDependent,
  isOtherParentsQualifyingChild,
  isQualifyingChildRelationship,
  livedWithTaxpayerOverHalfYear,
  type Claimant,
  type DependentFactValue,
} from "../../src/facts/index.js";
import { isEicQualifyingChild } from "../../src/federal/schedule-eic/qualifyingChild.js";

const niece: DependentFactValue = {
  firstName: "Jessica",
  lastName: "Davies",
  ssn: "400-00-0003",
  relationship: "Niece",
  dob: "08/12/2014",
  monthsLivedWithYou: 12,
  usCitizenOrResident: true,
};

/* A single filer born in 1985 with an SSN: older than every child here. */
const filer: Claimant = { joint: false, dob: "01/01/1985", ssn: "400-00-0001" };

describe("ageAtYearEnd", () => {
  it("is the tax year less the birth year (a birthday on December 31 counts)", () => {
    expect(ageAtYearEnd("08/12/2014", 2025)).toBe(11);
    expect(ageAtYearEnd("12/30/2008", 2025)).toBe(17);
  });

  it("is unknown without a readable date", () => {
    expect(ageAtYearEnd(undefined, 2025)).toBeUndefined();
    expect(ageAtYearEnd("2014-08-12", 2025)).toBeUndefined();
  });
});

describe("isQualifyingChildRelationship", () => {
  it("takes every descendant the instructions name, and an adopted child", () => {
    for (const relationship of ["Son", "Great-granddaughter", "Grandnephew", "Adopted child"]) {
      expect(isQualifyingChildRelationship(relationship)).toBe(true);
    }
    expect(isQualifyingChildRelationship("Parent")).toBe(false);
  });
});

describe("livedWithTaxpayerOverHalfYear", () => {
  it("counts the months the child was alive when born in the year", () => {
    const born = { ...niece, dob: "10/01/2025", monthsLivedWithYou: 3 };
    expect(livedWithTaxpayerOverHalfYear(born, 2025)).toBe(true);
    expect(livedWithTaxpayerOverHalfYear({ ...born, monthsLivedWithYou: 1 }, 2025)).toBe(false);
  });

  it("counts the months since the placement for a child adopted or placed in the year", () => {
    const foster = {
      ...niece,
      relationship: "Foster child",
      dob: "03/03/2020",
      placedWithYou: "09/01/2025",
      monthsLivedWithYou: 4,
    };
    expect(livedWithTaxpayerOverHalfYear(foster, 2025)).toBe(true);
    expect(dependentCredit(foster, 2025, filer)).toBe("child_tax_credit");
    expect(livedWithTaxpayerOverHalfYear({ ...foster, monthsLivedWithYou: 1 }, 2025)).toBe(false);
  });

  it("is unknown without the months", () => {
    expect(livedWithTaxpayerOverHalfYear({ ...niece, monthsLivedWithYou: undefined }, 2025)).toBe(
      undefined,
    );
  });
});

describe("dependentCredit", () => {
  it("a qualifying child under 17 with an SSN takes the child tax credit", () => {
    expect(dependentCredit(niece, 2025, filer)).toBe("child_tax_credit");
  });

  it("a child born in October who lived at home since birth takes the child tax credit", () => {
    expect(
      dependentCredit({ ...niece, dob: "10/01/2025", monthsLivedWithYou: 3 }, 2025, filer),
    ).toBe("child_tax_credit");
  });

  it("a child who turned 17 on December 30 takes the credit for other dependents (Example 1)", () => {
    expect(dependentCredit({ ...niece, dob: "12/30/2008" }, 2025, filer)).toBe("other_dependents");
  });

  it("a parent takes the credit for other dependents", () => {
    const parent = { ...niece, relationship: "Parent", dob: "03/03/1955", grossIncome: 0 };
    expect(dependentCredit(parent, 2025, filer)).toBe("other_dependents");
  });

  it("a child with an ITIN and no SSN takes only the credit for other dependents", () => {
    expect(dependentCredit({ ...niece, ssn: undefined, tin: "900-70-0001" }, 2025, filer)).toBe(
      "other_dependents",
    );
  });

  it("a child who lived at home half the year or less waits for the Form 8332 answer", () => {
    const apart = { ...niece, monthsLivedWithYou: 2 };
    expect(dependentCredit(apart, 2025, filer)).toBeUndefined();
    expect(dependentCredit({ ...apart, form8332Release: true }, 2025, filer)).toBe(
      "child_tax_credit",
    );
  });

  /*
   * irs-1040-inst-2025::sec::is-your-qualifying-relative::b01: a qualifying
   * relative is a person "Who wasn't a qualifying child (see Step 1) of any
   * taxpayer for 2025". With no Form 8332 release, a child who lived here 3
   * months is the other parent's qualifying child, so no dependent here.
   */
  it("a child who lived at home half the year or less with no release is not a dependent", () => {
    const son = {
      ...niece,
      relationship: "Son",
      monthsLivedWithYou: 3,
      form8332Release: false,
      qualifyingChildOfAnotherTaxpayer: true,
    };
    expect(isOtherParentsQualifyingChild(son, 2025)).toBe(true);
    expect(dependentCredit(son, 2025, filer)).toBe("none");
    const facts = [{ key: "dependent.a", value: son, category: "dependents" }];
    expect(getClaimedDependentFacts(facts, 2025, filer)).toEqual([]);
    expect(isOtherParentsQualifyingChild({ ...son, form8332Release: true }, 2025)).toBe(false);
    expect(isOtherParentsQualifyingChild({ ...son, monthsLivedWithYou: 7 }, 2025)).toBe(false);
    expect(isOtherParentsQualifyingChild({ ...son, relationship: "Parent" }, 2025)).toBe(false);
  });

  /*
   * The qualifying child age test is under 19, under 24 and a full-time
   * student, or permanently disabled (irs-1040-inst-2025::sec::who-qualifies-as-your::b02),
   * not the child tax credit's under 17. So a 17-year-old who lived with the
   * other parent is still that parent's qualifying child: no credit for other
   * dependents here without a release.
   */
  it("a child of 17 to 23 who lived with the other parent is that parent's qualifying child", () => {
    const son = {
      ...niece,
      relationship: "Son",
      monthsLivedWithYou: 3,
      form8332Release: false,
      qualifyingChildOfAnotherTaxpayer: true,
    };
    const seventeen = { ...son, dob: "03/01/2008" };
    expect(isOtherParentsQualifyingChild(seventeen, 2025)).toBe(true);
    expect(dependentCredit(seventeen, 2025, filer)).toBe("none");
    const facts = [{ key: "dependent.a", value: seventeen, category: "dependents" }];
    expect(getClaimedDependentFacts(facts, 2025, filer)).toEqual([]);
    const student = { ...son, dob: "03/01/2004", fullTimeStudent: true };
    expect(dependentCredit(student, 2025, filer)).toBe("none");
    const disabled = { ...son, dob: "03/01/1990", permanentlyDisabled: true };
    expect(dependentCredit(disabled, 2025, filer)).toBe("none");
    const notStudent = {
      ...son,
      dob: "03/01/2004",
      fullTimeStudent: false,
      permanentlyDisabled: false,
      grossIncome: 0,
    };
    expect(dependentCredit(notStudent, 2025, filer)).toBe("other_dependents");
    expect(dependentCredit({ ...seventeen, form8332Release: true }, 2025, filer)).toBe(
      "other_dependents",
    );
    expect(
      dependentCredit({ ...seventeen, form8332Release: undefined }, 2025, filer),
    ).toBeUndefined();
  });

  /*
   * irs-1040-inst-2025::sec::definitions-and-special-rules::b02: "only the
   * noncustodial parent can claim the child for purposes of the child tax
   * credit and credit for other dependents"; ::b03: the custodial parent keeps
   * head of household, the dependent care credit and the EIC.
   */
  it("a child the custodial parent released on Form 8332 earns neither credit on that parent's return", () => {
    const released = { ...niece, relationship: "Daughter", releasedToNoncustodialParent: true };
    expect(dependentCredit(released, 2025, filer)).toBe("none");
    expect(isClaimedDependent(released)).toBe(false);
    expect(livedWithTaxpayerOverHalfYear(released, 2025)).toBe(true);
    expect(isEicQualifyingChild({ ...released, livedInUs: true }, ["01/01/1985"], 2025)).toBe(true);
    expect(dependentCredit({ ...released, releasedToNoncustodialParent: false }, 2025, filer)).toBe(
      "child_tax_credit",
    );
  });

  it("the claimed dependents leave out a released child and keep every other dependent fact", () => {
    const row = (key: string, value: DependentFactValue) => ({
      key,
      value,
      category: "dependents",
    });
    const facts = [
      row("dependent.a", niece),
      row("dependent.b", { ...niece, releasedToNoncustodialParent: true }),
      row("dependent.c", { ...niece, monthsLivedWithYou: 2, form8332Release: true }),
    ];
    expect(getDependentFacts(facts).map((fact) => fact.dependentSlug)).toEqual(["a", "b", "c"]);
    expect(getClaimedDependentFacts(facts, 2025, filer).map((fact) => fact.dependentSlug)).toEqual([
      "a",
      "c",
    ]);
  });

  it("waits while the date of birth, the months in the home or the citizenship is unknown", () => {
    expect(dependentCredit({ ...niece, dob: undefined }, 2025, filer)).toBeUndefined();
    expect(
      dependentCredit({ ...niece, monthsLivedWithYou: undefined }, 2025, filer),
    ).toBeUndefined();
    expect(
      dependentCredit({ ...niece, usCitizenOrResident: undefined }, 2025, filer),
    ).toBeUndefined();
  });

  it("earns nothing without a taxpayer identification number, and says so", () => {
    expect(dependentCredit({ ...niece, ssn: undefined }, 2025, filer)).toBe("none");
  });

  it("earns nothing when not a citizen or resident", () => {
    expect(dependentCredit({ ...niece, usCitizenOrResident: false }, 2025, filer)).toBe("none");
  });
});

/*
 * 1040-F7: "If you want to claim the child tax credit, you must have a valid
 * SSN ... If you are filing a joint return, only one spouse is required to
 * have a valid SSN" (irs-1040-inst-2025::sec::who-qualifies-as-your::b01); the
 * credit for other dependents needs "either an SSN or ITIN" (::b02).
 */
describe("the filers' own numbers", () => {
  const itin = "912-70-1234";

  it("a single filer with an ITIN gets the credit for other dependents, not the child tax credit", () => {
    expect(dependentCredit(niece, 2025, { ...filer, ssn: itin, itin: true })).toBe(
      "other_dependents",
    );
  });

  it("a number that starts with 9 waits for the answer that says whether it is an ITIN", () => {
    expect(dependentCredit(niece, 2025, { ...filer, ssn: itin })).toBeUndefined();
    expect(dependentCredit(niece, 2025, { ...filer, ssn: itin, itin: false })).toBe(
      "child_tax_credit",
    );
    expect(claimantMissingKeys({ ...filer, ssn: itin })).toEqual([FILER_ITIN_KEYS.taxpayer]);
    expect(claimantMissingKeys(filer)).toEqual([]);
  });

  it("on a joint return one spouse's SSN is enough", () => {
    const joint = { ...filer, joint: true, spouseDob: "01/01/1986", ssn: itin, itin: true };
    expect(dependentCredit(niece, 2025, { ...joint, spouseSsn: "400-00-0002" })).toBe(
      "child_tax_credit",
    );
    const both = { ...joint, spouseSsn: "913-70-1234", spouseItin: true };
    expect(dependentCredit(niece, 2025, both)).toBe("other_dependents");
  });

  it("waits while a filer's number is missing", () => {
    expect(dependentCredit(niece, 2025, { ...filer, ssn: undefined })).toBeUndefined();
  });
});

/*
 * facts-2: an SSN not valid for employment or issued after the due date is not
 * the valid SSN the child tax credit needs (section 24(h)(7)), but it is still
 * a number for the credit for other dependents (section 24(h)(4)(C)).
 */
describe("an SSN not valid for employment", () => {
  it("the taxpayer's: the credit for other dependents; with no answer, the child tax credit", () => {
    expect(dependentCredit(niece, 2025, { ...filer, ssnNotValid: true })).toBe("other_dependents");
    expect(dependentCredit(niece, 2025, { ...filer, ssnNotValid: false })).toBe("child_tax_credit");
  });

  it("on a joint return the spouse's valid SSN is enough, and the other one waits for its ITIN answer", () => {
    const joint = { ...filer, joint: true, spouseDob: "01/01/1986", ssnNotValid: true };
    expect(dependentCredit(niece, 2025, { ...joint, spouseSsn: "400-00-0002" })).toBe(
      "child_tax_credit",
    );
    expect(
      dependentCredit(niece, 2025, { ...joint, spouseSsn: "400-00-0002", spouseSsnNotValid: true }),
    ).toBe("other_dependents");
    expect(dependentCredit(niece, 2025, { ...joint, spouseSsn: "913-70-1234" })).toBeUndefined();
  });

  it("the child's: the credit for other dependents", () => {
    const child = { ...niece, relationship: "Daughter", ssnNotValidForEmployment: true };
    expect(dependentCredit(child, 2025, filer)).toBe("other_dependents");
  });
});

/*
 * 1040-F9: "Under age 19 at the end of 2025 and younger than you (or your
 * spouse if filing jointly)" (irs-1040-inst-2025::sec::who-qualifies-as-your::b02;
 * usc-26-2025::sec::s152::c-3). A 15-year-old who claims a 16-year-old brother
 * claims a qualifying relative: the credit for other dependents, not the $2,200
 * child tax credit.
 */
describe("younger than the filer", () => {
  const brother = { ...niece, relationship: "Brother", dob: "01/01/2009", grossIncome: 0 };
  const young = { ...filer, dob: "03/01/2010" };

  it("an older brother is not the filer's qualifying child", () => {
    expect(dependentCredit(brother, 2025, young)).toBe("other_dependents");
  });

  it("on a joint return an older spouse makes him one", () => {
    const joint = { ...young, joint: true, spouseDob: "05/05/1990", spouseSsn: "400-00-0002" };
    expect(dependentCredit(brother, 2025, joint)).toBe("child_tax_credit");
  });

  it("a permanently and totally disabled sibling is treated as younger", () => {
    const disabled = { ...brother, dob: "01/01/2000", permanentlyDisabled: true };
    expect(dependentCredit(disabled, 2025, young)).toBe("other_dependents");
    expect(
      getClaimedDependentFacts(
        [{ key: "dependent.b", value: disabled, category: "dependents" }],
        2025,
        young,
      ),
    ).toHaveLength(1);
  });

  it("waits while the filer's date of birth is missing", () => {
    expect(dependentCredit(brother, 2025, { ...filer, dob: undefined })).toBeUndefined();
  });
});

/*
 * 1040-F16: a qualifying relative is a person "Who wasn't a qualifying child
 * (see Step 1) of any taxpayer for 2025. For this purpose, a person isn't a
 * taxpayer if the person isn't required to file a U.S. income tax return and
 * either doesn't file such a return or files only to get a refund"
 * (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01).
 */
describe("a child who lived with someone who is not a taxpayer", () => {
  const apart = {
    ...niece,
    dob: "05/05/2015",
    monthsLivedWithYou: 0,
    form8332Release: false,
    grossIncome: 0,
  };
  const facts = (value: DependentFactValue) => [
    { key: "dependent.n", value, category: "dependents" },
  ];

  it("a niece whose mother files no return is a qualifying relative: the credit for other dependents", () => {
    const niece10 = { ...apart, qualifyingChildOfAnotherTaxpayer: false };
    expect(isOtherParentsQualifyingChild(niece10, 2025)).toBe(false);
    expect(dependentCredit(niece10, 2025, filer)).toBe("other_dependents");
    expect(getClaimedDependentFacts(facts(niece10), 2025, filer)).toHaveLength(1);
  });

  it("the other person's qualifying child is no dependent here", () => {
    const theirs = { ...apart, qualifyingChildOfAnotherTaxpayer: true };
    expect(dependentCredit(theirs, 2025, filer)).toBe("none");
    expect(getClaimedDependentFacts(facts(theirs), 2025, filer)).toEqual([]);
  });

  it("waits for the answer", () => {
    expect(dependentCredit(apart, 2025, filer)).toBeUndefined();
  });
});

/*
 * 1040-F17: a qualifying relative "had gross income of less than $5,200 in
 * 2025", and a person who is not a listed relative "lived with you all year as
 * a member of your household" (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01).
 */
describe("the qualifying relative tests", () => {
  const parent = { ...niece, relationship: "Mother", dob: "03/03/1950", monthsLivedWithYou: 0 };
  const facts = (value: DependentFactValue) => [
    { key: "dependent.p", value, category: "dependents" },
  ];

  it("a parent with $8,000 of gross income is no dependent: no $500 credit", () => {
    const earner = { ...parent, grossIncome: 8000 };
    expect(dependentCredit(earner, 2025, filer)).toBe("none");
    expect(getClaimedDependentFacts(facts(earner), 2025, filer)).toEqual([]);
    expect(dependentCredit({ ...parent, grossIncome: 5199 }, 2025, filer)).toBe("other_dependents");
  });

  it("a cousin who lived with the taxpayer 6 months is no dependent", () => {
    const cousin = { ...parent, relationship: "Cousin", monthsLivedWithYou: 6, grossIncome: 0 };
    expect(dependentCredit(cousin, 2025, filer)).toBe("none");
    expect(getClaimedDependentFacts(facts(cousin), 2025, filer)).toEqual([]);
    expect(dependentCredit({ ...cousin, monthsLivedWithYou: 12 }, 2025, filer)).toBe(
      "other_dependents",
    );
  });

  it("waits for a relative's gross income, but never asks it of a qualifying child", () => {
    expect(dependentCredit(parent, 2025, filer)).toBeUndefined();
    expect(dependentCredit(niece, 2025, filer)).toBe("child_tax_credit");
  });

  it("a disabled relative's sheltered workshop income is left out", () => {
    const disabled = { ...parent, grossIncome: 9000, permanentlyDisabled: true };
    expect(dependentCredit(disabled, 2025, filer)).toBeUndefined();
    expect(dependentCredit({ ...disabled, shelteredWorkshopIncome: 6000 }, 2025, filer)).toBe(
      "other_dependents",
    );
  });
});

/*
 * schedule-8812-F4: "If your qualifying child was born and died in 2025 and
 * you do not have an SSN for the child, attach a copy of the child's birth
 * certificate, death certificate, or hospital records"
 * (irs-1040s8-inst-2025::sec::taxpayer-identification-number::b02).
 */
describe("a child born and died in the year with no SSN", () => {
  const newborn = {
    ...niece,
    ssn: undefined,
    relationship: "Son",
    dob: "03/02/2025",
    dateOfDeath: "03/20/2025",
    monthsLivedWithYou: 1,
  };

  it("takes the child tax credit", () => {
    expect(dependentCredit(newborn, 2025, filer)).toBe("child_tax_credit");
  });

  it("a child who died in a later year still needs an SSN", () => {
    const living = { ...newborn, dateOfDeath: undefined, monthsLivedWithYou: 10 };
    expect(dependentCredit(living, 2025, filer)).toBe("none");
  });
});

/*
 * schedule-8812-F5: "If you are a U.S. citizen or U.S. national and your
 * adopted child lived with you all year as a member of your household in
 * 2025, that child meets condition (3)" (irs-1040s8-inst-2025::sec::credits-for-qualifying-children::b03).
 */
describe("an adopted child who is not a U.S. citizen or resident", () => {
  const adopted = {
    ...niece,
    ssn: undefined,
    tin: "900-93-0001",
    relationship: "Adopted daughter",
    usCitizenOrResident: false,
  };

  it("waits for the answer when the child lived with the taxpayer all year", () => {
    expect(dependentCredit(adopted, 2025, filer)).toBeUndefined();
  });

  it("takes the credit for other dependents when the taxpayer is a citizen or national", () => {
    expect(dependentCredit({ ...adopted, adoptedByCitizen: true }, 2025, filer)).toBe(
      "other_dependents",
    );
    expect(dependentCredit({ ...adopted, adoptedByCitizen: false }, 2025, filer)).toBe("none");
  });

  it("asks nothing for a child who lived away part of the year, or a niece", () => {
    expect(dependentCredit({ ...adopted, monthsLivedWithYou: 10 }, 2025, filer)).toBe("none");
    expect(dependentCredit({ ...adopted, relationship: "Niece" }, 2025, filer)).toBe("none");
  });
});
