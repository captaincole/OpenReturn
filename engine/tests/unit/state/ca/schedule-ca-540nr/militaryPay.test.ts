/*
 * Schedule CA (540NR) with the military pay of a servicemember domiciled
 * outside California (state/ca/schedule-ca-540nr/militaryPay.ts):
 * - line 1a column B takes the pay ("MPA");
 * - schedule-ca-540nr-F42: Part III line 29 (and lines 4, 23 and 24) use
 *   federal AGI less the pay;
 * - schedule-ca-540nr-F32: line 21 column C is the military taxpayer's
 *   Student Loan Interest Deduction Worksheet.
 */

import { describe, expect, it } from "vitest";
import {
  CA_MILITARY_PAY_KEY,
  CA_RESIDENCY_FACT_KEYS,
  makeStudentLoanInterestFactKey,
  makeW2FactKey,
  STUDENT_LOAN_KEYS,
  type CaResidencyFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { pevinScenario as pevin } from "../../../../scenarios/synthetic/pevin/index.js";
import { malenarin, nr, run, stated, withFacts } from "./helpers.js";

/* The person's Part I answers as a servicemember stationed in California and domiciled in another state. */
function asServicemember(facts: TaxFactRow[], domicileState: string): TaxFactRow[] {
  const row = facts.find((fact) => fact.key === CA_RESIDENCY_FACT_KEYS.taxpayer)!;
  const value = {
    ...(row.value as CaResidencyFactValue),
    domicileState,
    militaryStationState: "CA",
  };
  return withFacts(facts, [{ ...row, value }]);
}

describe("schedule-ca-540nr-F42: Part III with $40,000 of military pay (pevin, federal AGI $281,000)", () => {
  const facts = asServicemember(pevin.facts, "NV");

  it("asks for the pay, and the lines that take it wait for it", () => {
    const { pending, value } = run(facts, pevin.decisions);
    expect(pending()).toContain(CA_MILITARY_PAY_KEY);
    expect(value(nr("0.line.1a_subtractions"))).toBeUndefined();
    expect(value(nr("3.line.c27_total_ca_law"))).toBeUndefined();
    expect(value(nr("4.part3.30_itemized_or_standard_deduction"))).toBeUndefined();
    expect(value("form-540nr.1.line.18_deductions")).toBeUndefined();
  });

  it("line 29 is line 28: $241,000 is under the $252,203 threshold", () => {
    const { value, pending } = run([...facts, stated(CA_MILITARY_PAY_KEY, 40000)], pevin.decisions);
    expect(pending()).not.toContain(CA_MILITARY_PAY_KEY);
    // Line 1a column B: the pay; line 27 column D: federal AGI less it.
    expect(value(nr("0.line.1a_subtractions"))).toBe(40000);
    expect(value(nr("3.line.c27_total_ca_law"))).toBe(241000);
    // Line 4 column C: 26,000 less 7.5% of 241,000 (18,075) is 7,925; federal line 4 is 4,925.
    expect(value(nr("3.part3.4_medical_additions"))).toBe(3000);
    // Lines 23 to 25 (decision schedule-ca-540nr-2): 2% of 241,000 is 4,820; 7,000 less 4,820.
    expect(value(nr("4.part3.23_federal_agi"))).toBe(241000);
    expect(value(nr("4.part3.24_two_percent_of_agi"))).toBe(4820);
    expect(value(nr("4.part3.25_job_expenses_net"))).toBe(2180);
    // Line 28: 23,205 before, plus 3,000 and 800.
    expect(value(nr("4.part3.28_itemized_after_adjustments"))).toBe(27005);
    expect(value(nr("4.part3.29_itemized_after_agi_limit"))).toBe(27005);
  });

  it("without the pay, line 29 phases down with federal AGI: $21,477", () => {
    expect(run(pevin.facts, pevin.decisions).value(nr("4.part3.29_itemized_after_agi_limit"))).toBe(
      21477,
    );
  });
});

describe("schedule-ca-540nr-F32: line 21 column C for a servicemember domiciled in Texas", () => {
  const base = malenarin.facts.find((fact) => fact.category === "wages")!;
  const navy: TaxFactRow = {
    ...base,
    id: "f-navy",
    key: makeW2FactKey("us-navy"),
    value: {
      ...(base.value as W2FactValue),
      employerName: "U.S. Navy",
      box1: 45000,
      box3: 45000,
      box5: 45000,
      box13: { retirementPlan: false },
      box15: undefined,
      box16: undefined,
      box17: undefined,
    },
  };
  const facts = [
    ...asServicemember(malenarin.facts, "TX"),
    navy,
    stated(
      makeStudentLoanInterestFactKey("nelnet"),
      { lenderName: "Nelnet", box1: 2500 },
      "education",
    ),
    stated(STUDENT_LOAN_KEYS.claimedAsDependent, false, "education"),
    stated(CA_MILITARY_PAY_KEY, 45000),
  ];

  it("the federal $626 phases out on $96,244; California's worksheet takes off the $45,000 pay: $2,500, so column C is $1,874", () => {
    const { value } = run(facts);
    expect(value("form-1040.line.11b")).toBe(95618);
    expect(value(nr("2.line.c21_federal"))).toBe(626);
    expect(value(nr("2.line.c21_additions"))).toBe(1874);
    expect(value(nr("2.line.c21_total_ca_law"))).toBe(2500);
    // Line 27 column D: 95,618 less the 45,000 pay (line 1a column B) less 1,874.
    expect(value(nr("0.line.1a_subtractions"))).toBe(45000);
    expect(value(nr("3.line.c27_total_ca_law"))).toBe(48744);
    expect(value("form-540nr.1.line.17_agi_all_sources")).toBe(48744);
  });
});
