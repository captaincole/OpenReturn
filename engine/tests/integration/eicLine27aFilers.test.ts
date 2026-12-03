/*
 * Form 1040 line 27a through the product path, for the rules about the filers
 * themselves: Step 1, question 2 (irs-1040-inst-2025::sec::yes-continue-no-stop-8::b01,
 * ::yes-continue-no-stop-9::b01) and the age test at a 2025 death.
 */

import { describe, expect, it } from "vitest";
import { DATE_OF_DEATH_KEYS, FILER_ITIN_KEYS, SPOUSE_KEYS } from "../../src/facts/index.js";
import { eicTableCredit } from "../../src/federal/schedule-eic/credit.js";
import { settle } from "./eicHarness.js";

describe("Form 1040 line 27a, Step 1 question 2: an SSN for each filer", () => {
  it("takes no credit and checks line 27c for a filer with an ITIN", () => {
    const { outcome } = settle({
      status: "single",
      dependent: "nephew",
      wages: 15_000,
      extra: { [FILER_ITIN_KEYS.taxpayer]: true },
    });
    expect(outcome).toEqual({ kind: "none", checkLine27c: true });
  });

  it("asks whether a spouse's number that starts with 9 is an ITIN, then credits", () => {
    const { outcome, askedEic } = settle({
      status: "married_filing_jointly",
      dependent: "nephew",
      wages: 15_000,
    });
    expect(askedEic).toContain(FILER_ITIN_KEYS.spouse);
    expect(outcome).toEqual({ kind: "credit", amount: eicTableCredit(15_000, 1, true) });
  });
});

/*
 * Pub. 596 Rule 11 (irs-pub-596-2025::sec::rule-11-you-must-meet-the::b01, ::b02):
 * a person who died in 2025 meets the age test at the date of death.
 */
describe("Form 1040 line 27a without a qualifying child, with a death in 2025", () => {
  it("takes no credit for a single filer who died the day before reaching 25", () => {
    const { outcome } = settle({
      status: "single",
      dependent: "none",
      wages: 10_000,
      dob: "02/14/2000",
      extra: { [DATE_OF_DEATH_KEYS.taxpayer]: "02/12/2025" },
    });
    expect(outcome).toEqual({ kind: "none", checkLine27c: false });
  });

  it("credits a joint return whose spouse died at 64, the taxpayer being 67", () => {
    const { outcome } = settle({
      status: "married_filing_jointly",
      dependent: "none",
      wages: 10_000,
      dob: "03/01/1958",
      extra: {
        [SPOUSE_KEYS.dob]: "11/15/1960",
        [DATE_OF_DEATH_KEYS.spouse]: "08/10/2025",
      },
    });
    expect(outcome).toEqual({ kind: "credit", amount: eicTableCredit(10_000, 0, true) });
  });
});
