/*
 * FTB 3568's pure rules (lines.ts). The form and its instructions publish no
 * example with numbers, so each test is a stated rule of the instructions or
 * a limit of the form face.
 */

import { describe, expect, it } from "vitest";
import type { CaNoIdDependentFactValue } from "../../../../../src/facts/index.js";
import {
  answersComplete,
  bornAndDiedIn,
  citizenshipLine,
  documentBoxChecked,
  firstDocument,
  nameAtBirthLine,
  qualifiesForForm3568,
  yesNo,
  zipCodeDigits,
} from "../../../../../src/state/ca/3568/lines.js";

const COMPLETE: CaNoIdDependentFactValue = {
  residentOfMexicoOrCanada: true,
  eligibleForItinOrSsn: false,
  sex: "female",
  countryOfBirth: "Canada",
  foreignAddress: { street: "14 Rue Saint-Denis", city: "Montreal", country: "Canada" },
  citizenship: ["Canada"],
  documents: [{ type: "passport", issuedBy: "Canada" }],
};

describe("a child born and died in the year (ca-540-inst-2025::sec::line-10-dependent-exemptions::b04)", () => {
  it("is born and died in 2025 only when both dates are in 2025", () => {
    expect(bornAndDiedIn({ dob: "02/03/2025", dateOfDeath: "02/20/2025" }, 2025)).toBe(true);
    expect(bornAndDiedIn({ dob: "12/30/2024", dateOfDeath: "01/04/2025" }, 2025)).toBe(false);
    expect(bornAndDiedIn({ dob: "02/03/2025" }, 2025)).toBe(false);
    expect(bornAndDiedIn({ dob: "2025", dateOfDeath: "02/20/2025" }, 2025)).toBe(false);
  });
});

describe("FTB 3568 lines 2a and 2b (ca-3568-inst-2025::sec::line-2a::b01, ::line-2b::b01)", () => {
  it("a resident of Mexico or Canada who is not eligible for an ITIN or SSN may use the form", () => {
    expect(
      qualifiesForForm3568({ residentOfMexicoOrCanada: true, eligibleForItinOrSsn: false }),
    ).toBe(true);
  });

  it("2a No: the form cannot identify the dependent, whatever 2b says", () => {
    expect(qualifiesForForm3568({ residentOfMexicoOrCanada: false })).toBe(false);
    expect(
      qualifiesForForm3568({ residentOfMexicoOrCanada: false, eligibleForItinOrSsn: false }),
    ).toBe(false);
  });

  it("2b Yes: the form cannot identify the dependent", () => {
    expect(
      qualifiesForForm3568({ residentOfMexicoOrCanada: true, eligibleForItinOrSsn: true }),
    ).toBe(false);
    expect(qualifiesForForm3568({ eligibleForItinOrSsn: true })).toBe(false);
  });

  it("waits while either answer is missing", () => {
    expect(qualifiesForForm3568(undefined)).toBeUndefined();
    expect(qualifiesForForm3568({})).toBeUndefined();
    expect(qualifiesForForm3568({ residentOfMexicoOrCanada: true })).toBeUndefined();
    expect(qualifiesForForm3568({ eligibleForItinOrSsn: false })).toBeUndefined();
  });

  it("prints each answer as its radio option", () => {
    expect(yesNo(true)).toBe("yes");
    expect(yesNo(false)).toBe("no");
    expect(yesNo(undefined)).toBeUndefined();
  });
});

describe("FTB 3568 line 4, the name at birth if different (::line-4::b01)", () => {
  const current = { firstName: "Rosa", middleName: "Elena", lastName: "Ibarra" };

  it("prints a different name", () => {
    const atBirth = { firstName: "Rosa", middleName: "Elena", lastName: "Quintero Lopez" };
    expect(nameAtBirthLine(current, atBirth)).toEqual(atBirth);
  });

  it("is blank for the same name, case and spaces aside, or none stated", () => {
    expect(
      nameAtBirthLine(current, { firstName: "ROSA ", middleName: "elena", lastName: "Ibarra" }),
    ).toBeUndefined();
    expect(nameAtBirthLine(current, undefined)).toBeUndefined();
  });

  it("a different suffix alone is a different name", () => {
    expect(nameAtBirthLine(current, { ...current, suffix: "II" })).toEqual({
      ...current,
      suffix: "II",
    });
  });
});

describe("FTB 3568 line 7 (::line-7::b01)", () => {
  const documents = [
    { type: "national" as never, issuedBy: "x" },
    { type: "birth_certificate" as const, issuedBy: "Ontario" },
    { type: "uscis" as const, issuedBy: "USCIS", number: "A123", expirationDate: "01/01/2030" },
  ];

  it("checks the box of every document attached, and no other", () => {
    expect(documentBoxChecked(documents, "birth_certificate")).toBe(true);
    expect(documentBoxChecked(documents, "uscis")).toBe(true);
    expect(documentBoxChecked(documents, "passport")).toBe(false);
    expect(documentBoxChecked([], "other")).toBe(false);
  });

  it("enters only the first document's issuer, number and date", () => {
    expect(firstDocument(documents.slice(1))?.issuedBy).toBe("Ontario");
    expect(firstDocument([])).toBeUndefined();
    expect(firstDocument(undefined)).toBeUndefined();
  });

  it("lists each country of a dual citizen, in order, and is blank with none", () => {
    expect(citizenshipLine(["Mexico", " Canada "])).toBe("Mexico, Canada");
    expect(citizenshipLine(["", " "])).toBeUndefined();
    expect(citizenshipLine(undefined)).toBeUndefined();
  });
});

describe("FTB 3568 line 5's ZIP code (the form face: maximum 9 digits)", () => {
  it("keeps the digits of a ZIP+4", () => {
    expect(zipCodeDigits("92173-3041")).toBe("921733041");
    expect(zipCodeDigits("92173")).toBe("92173");
  });

  it("never prints more than 9 digits, and is blank with none", () => {
    expect(zipCodeDigits("92173-30419")).toBe("921733041");
    expect(zipCodeDigits(undefined)).toBeUndefined();
    expect(zipCodeDigits("--")).toBeUndefined();
  });
});

describe("FTB 3568 answers a filed form needs", () => {
  it("a complete set: sex, country of birth, foreign address, citizenship, a document", () => {
    expect(answersComplete(COMPLETE)).toBe(true);
  });

  it.each([
    ["sex", { sex: undefined }],
    ["country of birth", { countryOfBirth: " " }],
    ["foreign street", { foreignAddress: { ...COMPLETE.foreignAddress!, street: "" } }],
    ["foreign city", { foreignAddress: { ...COMPLETE.foreignAddress!, city: "" } }],
    [
      "a country other than Mexico or Canada",
      { foreignAddress: { ...COMPLETE.foreignAddress!, country: "Guatemala" as never } },
    ],
    ["citizenship", { citizenship: [] }],
    ["documents", { documents: [] }],
    ["a document's issuer", { documents: [{ type: "passport" as const, issuedBy: "" }] }],
  ])("is incomplete without %s", (_, change) => {
    expect(answersComplete({ ...COMPLETE, ...change })).toBe(false);
  });

  it("the place of birth, lines 4 and 5, the tax number and the school are optional", () => {
    expect(
      answersComplete({
        ...COMPLETE,
        birthCity: undefined,
        nameAtBirth: undefined,
        usMailingAddress: undefined,
        foreignTaxIdNumber: undefined,
        schoolOrCompany: undefined,
      }),
    ).toBe(true);
  });
});
