/*
 * Source: 2025 Form 1040, page 1 ("Your first name and middle initial";
 * irs-1040-face-2025::sec::face-page-1::b01) and the 2025 Residency box
 * (irs-1040-inst-2025::sec::nonresident-alien-spouse::b01, the EIC's question 3
 * at ::sec::yes-continue-no-stop-11::b01, and "The United States means the 50
 * states and the District of Columbia" at ::sec::definitions-and-special-rules-2::b12).
 */

import { describe, expect, it } from "vitest";
import { SPOUSE_KEYS } from "../../../../src/facts/index.js";
import { EIC_KEYS } from "../../../../src/facts/kinds/earnedIncomeCredit.js";
import type { Form1040FilingInfo } from "../../../../src/federal/1040/filingInfo.js";
import {
  headerFirstNameMi,
  headerMainHomeUsOverHalfYear,
  headerMfsSpouseFullName,
  headerSpouseFirstNameMi,
} from "../../../../src/federal/1040/header.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import type { FilingStatus } from "../../../../src/values.js";

type Fact = { key: string; value: unknown; category?: string };

const NAMES: Fact[] = [
  { key: "identity.name.first", value: "Egwene" },
  { key: "identity.name.middle_initial", value: "A" },
  { key: "identity.name.last", value: "Alvere" },
  { key: SPOUSE_KEYS.firstName, value: "Gawyn" },
  { key: SPOUSE_KEYS.middleInitial, value: "T" },
  { key: SPOUSE_KEYS.lastName, value: "Trakand" },
];

const info = (status: FilingStatus, facts: Fact[]) =>
  resolveFilingInfo({
    facts: facts.map((fact) => ({ category: "identity", ...fact })),
    decisions: [{ decisionKey: "decisions.scope.filing_status", decision: status }],
  }) as Form1040FilingInfo;

describe("1040-F1: the name fields carry the middle initial", () => {
  it("prints the taxpayer's and the joint spouse's first name and middle initial", () => {
    const joint = info("married_filing_jointly", NAMES);
    expect(headerFirstNameMi(undefined, joint)).toBe("Egwene A");
    expect(headerSpouseFirstNameMi(undefined, joint)).toBe("Gawyn T");
  });

  it("names a separate return's spouse with the middle initial", () => {
    expect(headerMfsSpouseFullName(undefined, info("married_filing_separately", NAMES))).toBe(
      "Gawyn T Trakand",
    );
  });

  it("prints the first name alone when no middle initial is stated", () => {
    const facts = NAMES.filter((fact) => !fact.key.endsWith("middle_initial"));
    expect(headerFirstNameMi(undefined, info("single", facts))).toBe("Egwene");
  });
});

const address = (state: string): Fact[] => [
  { key: "identity.address.street", value: "1 Main St" },
  { key: "identity.address.state", value: state },
];

describe("1040-F2: the main home in the U.S. box", () => {
  it("a stated EIC answer of no leaves the box blank, even with a California address", () => {
    const facts = [
      ...address("CA"),
      { key: EIC_KEYS.mainHomeInUs, value: false, category: "other" },
    ];
    expect(headerMainHomeUsOverHalfYear(undefined, info("single", facts))).toBeUndefined();
  });

  it("a home address in Puerto Rico or a territory does not check it", () => {
    for (const state of ["PR", "GU", "VI", "AS", "MP"]) {
      expect(headerMainHomeUsOverHalfYear(undefined, info("single", address(state)))).toBe(
        undefined,
      );
    }
  });

  it("a home address in a state checks it with no answer", () => {
    expect(headerMainHomeUsOverHalfYear(undefined, info("single", address("CA")))).toBe(true);
  });

  it("a stated yes checks it with a territory address", () => {
    const facts = [
      ...address("GU"),
      { key: EIC_KEYS.mainHomeInUs, value: true, category: "other" },
    ];
    expect(headerMainHomeUsOverHalfYear(undefined, info("single", facts))).toBe(true);
  });
});
