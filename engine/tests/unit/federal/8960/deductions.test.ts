/*
 * Form 8960 Part II lines 9b and 10 as functions of the lines they read.
 * Sources: irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income::b04
 * (the early withdrawal penalty goes on line 10);
 * ::line-9b-state-local-and-foreign-income-tax::b01, ::b02 (state, local and
 * foreign income taxes; "Sales taxes aren't deductible in computing NII").
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../src/defineForm.js";
import { line10, line9b } from "../../../../src/federal/8960/deductions.js";
import type { Form8960FilingInfo } from "../../../../src/federal/8960/filingInfo.js";
import type { Form8960 } from "../../../../src/federal/8960/types.js";

const accessor = (values: Record<string, unknown>) => values as unknown as FormAccessor<Form8960>;

const PENALTY = "schedule-1.1.line.18";
const SALES_ELECTION = "schedule-a.0.line.5a_general_sales_tax_election";
const LINE_5A = "schedule-a.0.line.5a_state_local_income_or_sales_tax";
const LINE_5B = "schedule-a.0.line.5b_real_estate_taxes";
const LINE_5C = "schedule-a.0.line.5c_personal_property_taxes";
const LINE_5E = "schedule-a.0.line.5e_salt_cap";
const LINE_6 = "schedule-a.0.line.6_other_taxes_amount";

describe("Form 8960 line 10 (8960-F5)", () => {
  it("deducts the early withdrawal penalty of Schedule 1 line 18", () => {
    // A $500 penalty in box 2 of a Form 1099-INT: line 11 rises by 500.
    expect(line10(accessor({ [PENALTY]: 500 }), {})).toBe(500);
  });

  it("adds the penalty to the stated modifications", () => {
    expect(line10(accessor({ [PENALTY]: 85 }), { additionalModifications: 1000 })).toBe(1085);
  });

  it("is blank with neither", () => {
    expect(line10(accessor({}), {})).toBeUndefined();
  });
});

describe("Form 8960 line 9b", () => {
  const allocated = (amount: number): Form8960FilingInfo => ({
    stateLocalTaxAllocableToInvestmentIncome: amount,
  });

  it("takes the allocation up to the state and local taxes deducted on line 5e", () => {
    expect(line9b(accessor({ [LINE_5A]: 9000, [LINE_5E]: 9000 }), allocated(3000))).toBe(3000);
    expect(line9b(accessor({ [LINE_5A]: 9000, [LINE_5E]: 9000 }), allocated(12000))).toBe(9000);
  });

  it("allows a foreign income tax deducted on Schedule A line 6 (8960-F6)", () => {
    // $2,000 of foreign income tax on dividends, deducted; no state tax.
    expect(line9b(accessor({ [LINE_6]: 2000 }), allocated(2000))).toBe(2000);
  });

  it("allows no general sales tax with the sales tax election (8960-F8)", () => {
    // $8,000 of sales tax on line 5a: none of it is deductible for NII.
    const salesOnly = accessor({ [SALES_ELECTION]: true, [LINE_5A]: 8000, [LINE_5E]: 8000 });
    expect(line9b(salesOnly, allocated(3000))).toBe(0);
  });

  it("with the sales tax election allows the property taxes of lines 5b and 5c", () => {
    const withProperty = accessor({
      [SALES_ELECTION]: true,
      [LINE_5A]: 8000,
      [LINE_5B]: 1500,
      [LINE_5C]: 500,
      [LINE_5E]: 10000,
    });
    expect(line9b(withProperty, allocated(3000))).toBe(2000);
  });

  it("is blank with no tax deducted or no allocation", () => {
    expect(line9b(accessor({}), allocated(3000))).toBeUndefined();
    expect(line9b(accessor({ [LINE_5E]: 9000 }), {})).toBeUndefined();
  });
});
