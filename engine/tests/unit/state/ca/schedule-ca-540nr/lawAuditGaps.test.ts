/*
 * Schedule CA (540NR) law audit: a gap on a line that a total reads leaves the
 * total blank behind it (gapsOnRead.ts), so columns D and E, Part IV and Form
 * 540NR never print a sum that drops the gap as $0. The bases are the
 * synthetic nonresident malenarin and the part-year itemizer pevin.
 */

import { describe, expect, it } from "vitest";
import {
  CA_NOL_CATEGORY,
  CA_NOL_KEYS,
  CA_TRIBAL_MEMBER_CATEGORY,
  CA_TRIBAL_MEMBER_KEYS,
  INVESTMENT_INTEREST_KEYS,
  makeFarmFactKey,
  makeTraditionalIraFactKey,
  type CaTribalMemberFactValue,
  type FarmFactValue,
} from "../../../../../src/facts/index.js";
import { pevinScenario as pevin } from "../../../../scenarios/synthetic/pevin/index.js";
import { malenarin, nr, run, stated, withFacts } from "./helpers.js";

const LINE_27_D = nr("3.line.c27_total_ca_law");
const LINE_27_E = nr("3.line.c27_ca_amounts");
const PART_IV_5 = nr("4.part4.5_california_taxable_income");

describe("schedule-ca-540nr-F3: a Schedule 1 gap reaches line 27 as a gap, not $0", () => {
  it("a stated nondeductible IRA amount that disagrees: lines 20 to 27 and Part IV are blank behind Schedule 1 line 20", () => {
    const iraKey = makeTraditionalIraFactKey("taxpayer");
    const ira = malenarin.facts.find((fact) => fact.key === iraKey)!;
    const facts = withFacts(malenarin.facts, [
      { ...ira, value: { ...(ira.value as object), nondeductibleContributions: 500 } },
    ]);
    const { gap, behindGapOf } = run(facts);
    expect(gap("schedule-1.1.line.20")).toBe(true);
    for (const field of [
      nr("2.line.c20_federal"),
      nr("3.line.c26_federal"),
      nr("3.line.c27_federal"),
      LINE_27_D,
      LINE_27_E,
      PART_IV_5,
    ]) {
      expect(behindGapOf(field)).toBe("schedule-1.1.line.20");
    }
  });
});

describe("schedule-ca-540nr-F8 and F31: a column B gap is not $0 in columns D and E", () => {
  it("a $20,000 California NOL carryover (FTB 3805V, Form 540 only): lines 9b1 and 9b2 to Part IV are behind the gap", () => {
    const carryover = [
      { yearOfLoss: 2020, type: "GEN", initialLoss: 95000, carryoverFrom2024: 20000 },
    ];
    const { gap, behindGapOf } = run([
      ...malenarin.facts,
      stated(CA_NOL_KEYS.priorYearCarryovers, carryover, CA_NOL_CATEGORY),
    ]);
    expect(gap(nr("2.line.b9b2_subtractions"))).toBe(true);
    for (const field of [
      nr("2.line.b9b2_total_ca_law"),
      nr("2.line.b9b1_ca_amounts"),
      nr("2.line.b10_total_ca_law"),
      LINE_27_D,
      LINE_27_E,
      nr("4.part4.1_california_agi"),
      PART_IV_5,
      "form-540nr.1.line.35_ca_taxable_income",
    ]) {
      expect(behindGapOf(field)).toBeDefined();
    }
  });
});

describe("schedule-ca-540nr-F11: Part III subtotals do not drop FTB 3526's gap", () => {
  it("pevin with $15,000 of investment interest: line 9 column B is a gap, lines 18 and 30 and Form 540NR line 18 are behind it", () => {
    const facts = [
      ...pevin.facts,
      stated(INVESTMENT_INTEREST_KEYS.expensePaid, 15000, "investment_income"),
    ];
    const { gap, behindGapOf } = run(facts, pevin.decisions);
    expect(gap(nr("3.part3.9_interest_subtractions"))).toBe(true);
    for (const field of [
      nr("4.part3.18_itemized_total_combined"),
      nr("4.part3.30_itemized_or_standard_deduction"),
      nr("4.part4.2_deductions_from_line_30"),
      "form-540nr.1.line.18_deductions",
    ]) {
      expect(behindGapOf(field)).toBe(nr("3.part3.9_interest_subtractions"));
    }
  });
});

const tribalMember: CaTribalMemberFactValue = {
  tribeName: "Made-up Band",
  enrollmentNumber: "MB-1",
  federallyRecognizedCaliforniaTribe: true,
  residesInOwnTribesIndianCountry: true,
  residences: [{ reservation: "Made-up Rancheria", from: "2025-01-01", to: "2025-12-31" }],
  designee: { name: "A Designee", title: "Officer" },
  exemptIncome: [{ source: "U.S. Navy", type: "military", amount: 30000 }],
  propertiesOutsideIndianCountry: [],
};

describe("schedule-ca-540nr-F12 and F14: lines 25 and 30 do not drop the military pay gap", () => {
  it("pevin as a tribal member with $30,000 exempt military pay: line 24 is a gap; lines 25, 29, 30 and Form 540NR line 18 are behind it", () => {
    const facts = [
      ...pevin.facts,
      stated(CA_TRIBAL_MEMBER_KEYS.taxpayer, tribalMember, CA_TRIBAL_MEMBER_CATEGORY),
    ];
    const { gap, value, behindGapOf } = run(facts, pevin.decisions);
    const line24 = nr("4.part3.24_two_percent_of_agi");
    expect(gap(line24)).toBe(true);
    for (const field of [
      nr("4.part3.25_job_expenses_net"),
      nr("4.part3.29_itemized_after_agi_limit"),
      nr("4.part3.30_itemized_or_standard_deduction"),
      "form-540nr.1.line.18_deductions",
    ]) {
      expect(behindGapOf(field)).toBe(line24);
    }
    // Line 30 never falls back to the $5,706 standard deduction behind the gap.
    expect(value(nr("4.part3.30_itemized_or_standard_deduction"))).toBeUndefined();
  });
});

const passiveFarm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Walnuts",
  code: "111330",
  accountingMethod: "cash",
  materiallyParticipated: false,
  paymentsRequire1099: false,
  productSales: 40000,
  expenses: { supplies: 10000 },
  newDepreciableProperty: false,
};

describe("schedule-ca-540nr-F24: a passive farm's Schedule 1 line 6 gap reaches line 27", () => {
  it("a $30,000 passive farm profit: line 6 and lines 10 and 27 in columns A and D are not computed", () => {
    const facts = [
      ...malenarin.facts,
      stated(makeFarmFactKey("walnuts"), passiveFarm, "self_employment"),
    ];
    const { gap, value, behindGapOf } = run(facts);
    expect(gap("schedule-1.0.line.6")).toBe(true);
    for (const field of [
      nr("1.line.b6_federal"),
      nr("2.line.b10_federal"),
      nr("2.line.b10_total_ca_law"),
      LINE_27_D,
    ]) {
      expect(value(field)).toBeUndefined();
      expect(behindGapOf(field) ?? (gap(field) ? field : undefined)).toBeDefined();
    }
  });
});
