/*
 * Schedule P (540) Section B1 on its own (src/state/ca/schedule-p/sectionB1.ts),
 * with a stand-in reader for Form 540's lines: which filing status takes
 * which credit, the renter's credit record, Form 540 without Schedule P (540),
 * and a Form 540NR return.
 */

import { describe, expect, it } from "vitest";
import type { CaRentersCreditFactValue } from "../../../../../src/facts/index.js";
import type { SchedulePFilingInfo } from "../../../../../src/state/ca/schedule-p/filingInfo.js";
import {
  householdCreditsOnReturn,
  rentersCreditOnReturn,
  sectionB1Credits,
} from "../../../../../src/state/ca/schedule-p/sectionB1.js";
import type { FilingStatus } from "../../../../../src/values.js";

const FORM_540 = {
  "form-540.line.35_total_tax_after_credits": 1085,
  "form-540.line.19_taxable_income": 47587,
  "form-540.line.17_ca_agi": 53293,
};
const read =
  (fields: Record<string, unknown> = FORM_540) =>
  (fieldId: string): unknown =>
    fields[fieldId];

const RENTED_ALL_YEAR: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};

function info(status: FilingStatus, extra: Partial<SchedulePFilingInfo> = {}): SchedulePFilingInfo {
  return {
    filingStatus: status,
    mustFile: { "form-540": { value: true } },
    ...extra,
  } as unknown as SchedulePFilingInfo;
}

describe("lines 12 and 13 by filing status", () => {
  const both = { jointCustodyHeadOfHousehold: true, dependentParent: true };

  it("a single filer takes the joint custody credit on line 12 and never line 13", () => {
    const credits = sectionB1Credits(read(), info("single", { caHouseholdCredits: both }));
    expect(credits[12]).toBe(326);
    expect(credits[13]).toBeNull();
  });

  it("married/RDP filing separately with both: claim only one, line 12", () => {
    const credits = sectionB1Credits(
      read(),
      info("married_filing_separately", { caHouseholdCredits: both }),
    );
    expect(credits[12]).toBe(326);
    expect(credits[13]).toBeNull();
  });

  it("married/RDP filing separately with the dependent parent credit alone takes line 13", () => {
    const claim = { dependentParent: true };
    const credits = sectionB1Credits(
      read(),
      info("married_filing_separately", { caHouseholdCredits: claim }),
    );
    expect(credits[12]).toBeNull();
    expect(credits[13]).toBe(326);
  });

  it("head of household, joint and qualifying surviving spouse filers take neither", () => {
    for (const status of [
      "head_of_household",
      "married_filing_jointly",
      "qualifying_surviving_spouse",
    ] as const) {
      const credits = sectionB1Credits(read(), info(status, { caHouseholdCredits: both }));
      expect([credits[12], credits[13]]).toEqual([null, null]);
    }
  });

  it("a single filer cannot take the dependent parent credit", () => {
    const credits = sectionB1Credits(
      read(),
      info("single", { caHouseholdCredits: { dependentParent: true } }),
    );
    expect(credits[13]).toBeNull();
  });
});

describe("line 15, the renter's credit", () => {
  it("is $60 for a single filer within $53,994 and $120 for a joint filer within $107,988", () => {
    const single = sectionB1Credits(
      read(),
      info("single", { caRentersCreditRecord: RENTED_ALL_YEAR }),
    );
    expect(single[15]).toBe(60);
    const joint = sectionB1Credits(
      read({ ...FORM_540, "form-540.line.17_ca_agi": 107988 }),
      info("married_filing_jointly", { caRentersCreditRecord: RENTED_ALL_YEAR }),
    );
    expect(joint[15]).toBe(120);
  });

  it("takes the single limit and amount for married/RDP filing separately (ca-540nr-booklet-2025::sec::franchise-tax-board::b05)", () => {
    const mfs = info("married_filing_separately", { caRentersCreditRecord: RENTED_ALL_YEAR });
    expect(sectionB1Credits(read(), mfs)[15]).toBe(60);
    const over = read({ ...FORM_540, "form-540.line.17_ca_agi": 53995 });
    expect(sectionB1Credits(over, mfs)[15]).toBeNull();
  });

  it("with no record: no credit at any income, and nothing waits (decision schedule-p-2)", () => {
    const over = read({ ...FORM_540, "form-540.line.17_ca_agi": 60000 });
    expect(sectionB1Credits(over, info("single"))[15]).toBeNull();
    expect(sectionB1Credits(read(), info("single"))[15]).toBeNull();
    expect(sectionB1Credits(read({}), info("single"))[15]).toBeNull();
  });

  it("waits while the record stops short of an answer it needs", () => {
    const record = { paidRentHalfYear: true } as CaRentersCreditFactValue;
    expect(
      sectionB1Credits(read(), info("single", { caRentersCreditRecord: record }))[15],
    ).toBeUndefined();
  });
});

describe("line 14 limits", () => {
  it("is none with California AGI over $98,652", () => {
    const over = read({ ...FORM_540, "form-540.line.17_ca_agi": 98653 });
    const claim = { seniorHeadOfHousehold: true };
    expect(sectionB1Credits(over, info("single", { caHouseholdCredits: claim }))[14]).toBeNull();
  });
});

describe("Form 540 without Schedule P (540)", () => {
  const fields = { ...FORM_540, "form-540.line.40_child_dependent_care_credit": 200 };
  const claimAll = info("single", {
    caHouseholdCredits: { jointCustodyHeadOfHousehold: true, seniorHeadOfHousehold: true },
    caRentersCreditRecord: RENTED_ALL_YEAR,
  });

  it("takes each credit up to line 35 less line 40 and the credits before it", () => {
    // 1,085 − 200 = 885: joint custody 326, senior 952 → 559, renter's 0 left.
    expect(householdCreditsOnReturn(read(fields), claimAll)).toEqual([
      { code: "170", name: "Joint Custody HOH", amount: 326 },
      { code: "163", name: "Senior HOH", amount: 559 },
    ]);
    expect(rentersCreditOnReturn(read(fields), claimAll)).toBe(0);
  });

  it("reads Schedule P (540) column (b) when it is completed", () => {
    const withP = info("single", {
      caHouseholdCredits: { seniorHeadOfHousehold: true },
      mustFile: { "form-540": { value: true }, "schedule-p": { value: true } },
    } as unknown as Partial<SchedulePFilingInfo>);
    const fromP = read({ ...FORM_540, "schedule-p.2.part3.14_senior_hoh_credit_used_col_b": 700 });
    expect(householdCreditsOnReturn(fromP, withP)).toEqual([
      { code: "163", name: "Senior HOH", amount: 700 },
    ]);
  });

  it("claims nothing with no household fact", () => {
    expect(householdCreditsOnReturn(read(), info("single"))).toEqual([]);
  });
});

describe("a Form 540NR return", () => {
  it("is a gap for a claimed credit and blank with none", () => {
    const nonresident = (extra: Partial<SchedulePFilingInfo>) =>
      info("single", {
        mustFile: { "form-540nr": { value: true } },
        ...extra,
      } as unknown as Partial<SchedulePFilingInfo>);
    const claimed = sectionB1Credits(
      read(),
      nonresident({ caHouseholdCredits: { seniorHeadOfHousehold: true } }),
    );
    expect(claimed[14]).toMatchObject({ unsupported: true });
    expect(sectionB1Credits(read(), nonresident({}))[14]).toBeNull();
  });
});
