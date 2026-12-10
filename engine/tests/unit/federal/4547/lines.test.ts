/*
 * Form 4547 rules with no fact reading (src/federal/4547/lines.ts). The form
 * has no amounts and no published example with numbers; the instructions'
 * one worked example is a date: "for an election in 2026, the child must have
 * been born after December 31, 2008" (irs-4547-inst-2025::sec::account-beneficiary::b01).
 */

import { describe, expect, it } from "vitest";
import type { TrumpAccountElectionFactValue } from "../../../../src/facts/index.js";
import {
  ELECTION_YEAR,
  accountEligible,
  birthYear,
  childAddressLines,
  childIsOnForm,
  childMissingKeys,
  copiesOf,
  line6,
  line7,
  type Form4547Child,
} from "../../../../src/federal/4547/lines.js";
import { ssn } from "../../../../src/values.js";

const PILOT: TrumpAccountElectionFactValue = {
  openAccount: true,
  priorAccountElection: false,
  pilotContribution: true,
  usCitizen: true,
  anticipatedQualifyingChild: true,
  priorPilotElection: false,
  livesWithYou: true,
};

const child = (
  election: TrumpAccountElectionFactValue,
  more: Partial<Form4547Child> = {},
): Form4547Child => ({
  factKey: "trump_account.election.kid",
  dependentKey: "dependent.kid",
  elector: "taxpayer",
  firstName: "Kit",
  lastName: "Vale",
  detailsRecorded: true,
  ssn: ssn("400-00-1111"),
  dob: "06/01/2025",
  relationship: "Son",
  election,
  ...more,
});

describe("the account: under 18 at the end of the election year, with an SSN", () => {
  it("the instructions' example: an election in 2026 takes a child born after December 31, 2008", () => {
    expect(ELECTION_YEAR).toBe(2026);
    expect(accountEligible(child({}, { dob: "12/31/2008" }))).toBe(false);
    expect(accountEligible(child({}, { dob: "01/01/2009" }))).toBe(true);
  });

  it("no SSN: no account; no date of birth: it waits", () => {
    expect(accountEligible(child({}, { ssn: undefined }))).toBe(false);
    expect(accountEligible(child({}, { dob: undefined }))).toBeUndefined();
  });

  it("no details recorded yet: the SSN is not known, so both boxes wait and the column waits", () => {
    const unknown = {
      detailsRecorded: false,
      ssn: undefined,
      dob: undefined,
      firstName: undefined,
      lastName: undefined,
      relationship: undefined,
      dependentKey: undefined,
    };
    const opening = {
      openAccount: true,
      authorizedToOpen: true,
      pilotContribution: false,
      priorAccountElection: false,
    };
    expect(accountEligible(child(opening, unknown))).toBeUndefined();
    expect(line6(child(opening, unknown))).toBeUndefined();
    expect(line7(child(PILOT, unknown))).toBeUndefined();
    expect(childIsOnForm(child(opening, unknown))).toBe(true);
    expect(childMissingKeys(child(opening, unknown))).toEqual(["trump_account.election.kid"]);
  });

  it("an SSN not valid for employment, or issued late: no account, line 6 unchecked (4547-3)", () => {
    // "A valid SSN for purposes of Form 4547 is one that is valid for employment" (account-beneficiary::b01).
    const opening = {
      openAccount: true,
      authorizedToOpen: true,
      pilotContribution: false,
      priorAccountElection: false,
    };
    const notValid = { ssnNotValidForEmployment: true };
    expect(accountEligible(child({}, notValid))).toBe(false);
    expect(line6(child(opening, notValid))).toBe(false);
    expect(line6(child(opening))).toBe(true);
    expect(line6(child(opening, { ssnNotValidForEmployment: false }))).toBe(true);
  });

  it("too old wins over an unknown SSN", () => {
    const known = { detailsRecorded: false, ssn: undefined, dob: "01/01/2000" };
    expect(accountEligible(child({}, known))).toBe(false);
  });

  it("reads the year of birth from MM/DD/YYYY", () => {
    expect(birthYear("04/17/2025")).toBe(2025);
    expect(birthYear(undefined)).toBeUndefined();
  });
});

describe("line 6: authorized to open the account", () => {
  it("checked for an authorized filer who opens the account", () => {
    const opening = {
      openAccount: true,
      authorizedToOpen: true,
      pilotContribution: false,
      priorAccountElection: false,
    };
    expect(line6(child(opening, { dob: "08/09/2013" }))).toBe(true);
  });

  it("unchecked when the child already has an account and only the pilot election is made (line-6::b01)", () => {
    const pilotOnly = { ...PILOT, openAccount: false };
    expect(line6(child(pilotOnly))).toBe(false);
    expect(line7(child(pilotOnly))).toBe(true);
  });

  it("a filer who elects the pilot contribution is authorized by the qualifying child test (authorized-individual::b03)", () => {
    expect(line6(child({ ...PILOT, authorizedToOpen: false }))).toBe(true);
  });

  it("not authorized and no pilot contribution: unchecked, and the child leaves the form", () => {
    const notAuthorized = { openAccount: true, authorizedToOpen: false, pilotContribution: false };
    expect(line6(child(notAuthorized))).toBe(false);
    expect(childIsOnForm(child(notAuthorized))).toBe(false);
  });

  it("not authorized while line 7 still waits: line 6 waits too", () => {
    const waiting = { openAccount: true, authorizedToOpen: false, pilotContribution: true };
    expect(line6(child(waiting))).toBeUndefined();
  });

  it("a child too old for an account: unchecked", () => {
    const opening = {
      openAccount: true,
      authorizedToOpen: true,
      pilotContribution: false,
      priorAccountElection: false,
    };
    expect(line6(child(opening, { dob: "03/03/2007" }))).toBe(false);
  });

  it("waits for the open answer, then for the authorized answer", () => {
    expect(line6(child({}))).toBeUndefined();
    expect(line6(child({ openAccount: true, pilotContribution: false }))).toBeUndefined();
  });
});

describe("line 7: the pilot program contribution", () => {
  it("checked when every test passes and the filer wants it", () => {
    expect(line7(child(PILOT))).toBe(true);
  });

  it("the birth years are 2025 through 2028, both ends included", () => {
    expect(line7(child(PILOT, { dob: "12/31/2024" }))).toBe(false);
    expect(line7(child(PILOT, { dob: "01/01/2025" }))).toBe(true);
    expect(line7(child(PILOT, { dob: "12/31/2028" }))).toBe(true);
    expect(line7(child(PILOT, { dob: "01/01/2029" }))).toBe(false);
  });

  it("each stated test that fails unchecks it", () => {
    expect(line7(child({ ...PILOT, usCitizen: false }))).toBe(false);
    expect(line7(child({ ...PILOT, anticipatedQualifyingChild: false }))).toBe(false);
    expect(line7(child({ ...PILOT, priorPilotElection: true }))).toBe(false);
    expect(line7(child(PILOT, { ssn: undefined }))).toBe(false);
  });

  it("a dependent recorded as neither a citizen nor a resident is not a citizen", () => {
    expect(line7(child(PILOT, { usCitizenOrResident: false }))).toBe(false);
  });

  it("never checked when the filer does not want it, and waits for the answer", () => {
    expect(line7(child({ ...PILOT, pilotContribution: false }))).toBe(false);
    expect(line7(child({ ...PILOT, pilotContribution: undefined }))).toBeUndefined();
  });

  it("a missing answer waits, unless another test already fails", () => {
    expect(line7(child({ ...PILOT, usCitizen: undefined }))).toBeUndefined();
    expect(line7(child(PILOT, { dob: undefined }))).toBeUndefined();
    expect(line7(child({ ...PILOT, usCitizen: false }, { dob: undefined }))).toBe(false);
    expect(line7(child({ ...PILOT, usCitizen: undefined }, { dob: "05/05/2020" }))).toBe(false);
  });
});

describe("line 5: the child's address", () => {
  const usAddress = {
    street: "1 Elm Row",
    city: "Temple",
    county: "Bell",
    state: "TX",
    zip: "76502",
  };

  it("same as Part I: only the box", () => {
    expect(childAddressLines({ livesWithYou: true, address: usAddress })).toEqual({
      sameAsPartI: true,
    });
  });

  it("a U.S. address fills lines 5a to 5f", () => {
    expect(childAddressLines({ livesWithYou: false, address: usAddress })).toEqual({
      sameAsPartI: false,
      street: "1 Elm Row",
      apartment: undefined,
      city: "Temple",
      county: "Bell",
      state: "TX",
      zip: "76502",
    });
  });

  it("a foreign address fills 5a to 5c and 5g to 5i; 5d to 5f stay blank", () => {
    const foreign = {
      street: "12 Rue Verte",
      city: "Lyon",
      foreignCountry: "France",
      foreignPostalCode: "69001",
      county: "ignored",
    };
    const lines = childAddressLines({ livesWithYou: false, address: foreign });
    expect(lines.county).toBeUndefined();
    expect(lines.state).toBeUndefined();
    expect(lines.foreignCountry).toBe("France");
    expect(lines.foreignPostalCode).toBe("69001");
  });

  it("an address missing its county waits on the election fact", () => {
    const election = {
      ...PILOT,
      livesWithYou: false,
      address: { ...usAddress, county: undefined },
    };
    expect(childMissingKeys(child(election))).toEqual(["trump_account.election.kid"]);
  });
});

describe("what a column waits on", () => {
  it("nothing when every answer is in", () => {
    expect(childMissingKeys(child(PILOT))).toEqual([]);
  });

  it("the dependent fact too, while its date of birth is missing", () => {
    expect(childMissingKeys(child(PILOT, { dob: undefined }))).toEqual([
      "trump_account.election.kid",
      "dependent.kid",
    ]);
  });
});

describe("copies: one elector and two children on each form", () => {
  it("five children of the taxpayer and one of the spouse make four forms (part-ii-child-s-information::b01)", () => {
    const kids = [1, 2, 3, 4, 5].map((number) =>
      child(PILOT, { factKey: `trump_account.election.kid-${number}` }),
    );
    const spouseKid = child(PILOT, { factKey: "trump_account.election.sp", elector: "spouse" });
    const copies = copiesOf([kids[0]!, spouseKid, ...kids.slice(1)]);
    expect(copies.map((copy) => [copy.elector, copy.children.length])).toEqual([
      ["taxpayer", 2],
      ["taxpayer", 2],
      ["taxpayer", 1],
      ["spouse", 1],
    ]);
  });

  it("no children, no copies", () => {
    expect(copiesOf([])).toEqual([]);
  });
});
