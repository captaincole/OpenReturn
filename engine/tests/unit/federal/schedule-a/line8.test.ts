/*
 * Schedule A line 8's box (irs-1040sa-inst-2025::sec::line-8::b01, b03) and the
 * seller's name, identifying number and address next to line 8b
 * (::sec::line-8b::b02). The instructions print no numeric example for either:
 * the made-up taxpayer falendre with one answer changed, kari (a Form 1098 and
 * none of the new answers), and the pure functions.
 */

import { describe, expect, it } from "vitest";
import { evaluateDeductions } from "../../../../src/deductions/evaluate.js";
import { MORTGAGE_KEYS } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  MIXED_USE_GAP,
  mixedUseGap,
  proceedsNotAllForHome,
  sellerLine,
  SHARED_FORM_1098_GAP,
} from "../../../../src/federal/schedule-a/line8.js";
import { evaluateScenario } from "../../../../src/index.js";
import { falendreScenario as base } from "../../../scenarios/synthetic/falendre/index.js";
import { kariScenario } from "../../../scenarios/synthetic/kari/index.js";
import type { Scenario } from "../../../types.js";

const SELLER_TEXT = "Oren Thackeray, 400-00-5512, 88 Pecan Hollow Lane, Wimberley, TX 78676";

function evaluate(scenario: Scenario, facts: TaxFactRow[] = scenario.facts) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-line-8-test", taxYear: scenario.taxYear },
    facts,
    decisions: scenario.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-a")!;
  const field = (id: string) => form.fields.find((each) => each.fieldId === `schedule-a.0.${id}`)!;
  const value = (id: string) => {
    const { result: fieldResult } = field(id);
    return fieldResult.ok ? fieldResult.value : undefined;
  };
  const gap = (id: string) => {
    const { result: fieldResult } = field(id);
    return fieldResult.ok ? undefined : fieldResult.reason;
  };
  return { value, gap, missing: form.missingInputs };
}

const without = (key: string) => base.facts.filter((row) => row.key !== key);
const withValue = (key: string, value: unknown) =>
  base.facts.map((row) => (row.key === key ? { ...row, value } : row));

describe("pure rules", () => {
  it("checks the box when either loan's proceeds went partly elsewhere", () => {
    expect(proceedsNotAllForHome(true, undefined)).toBe(true);
    expect(proceedsNotAllForHome(false, true)).toBe(true);
    expect(proceedsNotAllForHome(false, false)).toBe(false);
    expect(proceedsNotAllForHome(undefined, undefined)).toBe(false);
  });

  it("leaves line 8a to Pub. 936 only for a Form 1098 loan with interest", () => {
    expect(mixedUseGap(4180, true)).toBe(MIXED_USE_GAP);
    expect(mixedUseGap(0, true)).toBeUndefined();
    expect(mixedUseGap(undefined, true)).toBeUndefined();
    expect(mixedUseGap(4180, false)).toBeUndefined();
    expect(mixedUseGap(4180, undefined)).toBeUndefined();
  });

  it("prints the seller line only with all three answers", () => {
    const seller = { name: "A Seller", identifyingNumber: "00-0000001", address: "1 Main St" };
    expect(sellerLine(seller)).toBe("A Seller, 00-0000001, 1 Main St");
    expect(sellerLine({ ...seller, address: undefined })).toBeUndefined();
    expect(sellerLine({ ...seller, identifyingNumber: undefined })).toBeUndefined();
  });
});

describe("the line 8 box", () => {
  it("is checked for falendre: her uncle's loan went partly to a car", () => {
    const { value } = evaluate(base);
    expect(value("line.8_home_mortgage_partial_use_checkbox")).toBe(true);
    expect(value("line.8a_mortgage_interest_form1098")).toBe(4180);
    expect(value("line.17_total_itemized_deductions")).toBe(32750);
  });

  it("is unchecked with neither answer, and no line changes", () => {
    const facts = base.facts.filter(
      (row) =>
        row.key !== MORTGAGE_KEYS.otherProceedsNotAllForHome &&
        row.key !== MORTGAGE_KEYS.form1098ProceedsNotAllForHome,
    );
    const { value, missing } = evaluate(base, facts);
    expect(value("line.8_home_mortgage_partial_use_checkbox")).toBe(false);
    expect(value("line.8e_total_mortgage_interest_points")).toBe(19350);
    expect(value("line.17_total_itemized_deductions")).toBe(32750);
    expect(missing).not.toContain(MORTGAGE_KEYS.otherProceedsNotAllForHome);
  });

  it("makes line 8a and its totals a gap for the Form 1098 loan (Pub. 936)", () => {
    const { value, gap } = evaluate(
      base,
      withValue(MORTGAGE_KEYS.form1098ProceedsNotAllForHome, true),
    );
    expect(value("line.8_home_mortgage_partial_use_checkbox")).toBe(true);
    for (const line of [
      "line.8a_mortgage_interest_form1098",
      "line.8e_total_mortgage_interest_points",
      "line.10_total_interest",
      "line.17_total_itemized_deductions",
    ]) {
      expect(gap(line)).toBe(MIXED_USE_GAP);
    }
    expect(value("line.8b_mortgage_interest_not_form1098")).toBe(15170);
  });

  it("hands the Form 1098 loan to the CPA in the itemize-or-standard comparison", () => {
    const facts = withValue(MORTGAGE_KEYS.form1098ProceedsNotAllForHome, true);
    const { items } = evaluateDeductions({
      taxYear: base.taxYear,
      facts,
      assumedKeys: new Set(),
      decisions: base.decisions,
    });
    const mortgage = items.find((item) => item.id === "mortgage_interest")!;
    expect(mortgage).toMatchObject({ status: "for_cpa" });
  });

  it("leaves a Form 1098 filer with no answers as before (kari)", () => {
    const { value } = evaluate(kariScenario);
    expect(value("line.8_home_mortgage_partial_use_checkbox")).toBe(false);
    expect(value("line.8a_mortgage_interest_form1098")).toBe(16800);
    expect(value("line.8b_seller_name_address")).toBeUndefined();
  });
});

describe("the seller next to line 8b", () => {
  it("prints the seller's name, SSN and address", () => {
    expect(evaluate(base).value("line.8b_seller_name_address")).toBe(SELLER_TEXT);
  });

  it("is blank by rule when no line 8b interest went to the seller", () => {
    const { value, missing } = evaluate(base, withValue(MORTGAGE_KEYS.paidToSeller, false));
    expect(value("line.8b_seller_name_address")).toBeUndefined();
    expect(missing).not.toContain(MORTGAGE_KEYS.sellerName);
  });

  it("asks whether the seller was paid when line 8b holds interest", () => {
    const { value, missing } = evaluate(base, without(MORTGAGE_KEYS.paidToSeller));
    expect(missing).toContain(MORTGAGE_KEYS.paidToSeller);
    expect(value("line.8b_seller_name_address")).toBeUndefined();
  });

  it("asks for each part of the seller's identification", () => {
    for (const key of [
      MORTGAGE_KEYS.sellerName,
      MORTGAGE_KEYS.sellerIdentifyingNumber,
      MORTGAGE_KEYS.sellerAddress,
    ]) {
      const { value, missing } = evaluate(base, without(key));
      expect(missing).toContain(key);
      expect(value("line.8b_seller_name_address")).toBeUndefined();
    }
  });

  it("asks line 8b's amount once an answer about its loan is stated", () => {
    const { value, missing } = evaluate(base, without(MORTGAGE_KEYS.interestNotForm1098));
    expect(missing).toContain(MORTGAGE_KEYS.interestNotForm1098);
    expect(value("line.8b_mortgage_interest_not_form1098")).toBeUndefined();
  });

  it("does not ask line 8b's amount with no answer about a line 8b loan (kari)", () => {
    expect(evaluate(kariScenario).missing).not.toContain(MORTGAGE_KEYS.interestNotForm1098);
  });

  it("asks nothing about a seller with no line 8b interest", () => {
    const facts = without(MORTGAGE_KEYS.paidToSeller).map((row) =>
      row.key === MORTGAGE_KEYS.interestNotForm1098 ? { ...row, value: 0 } : row,
    );
    expect(evaluate(base, facts).missing).not.toContain(MORTGAGE_KEYS.paidToSeller);
  });

  it("is a gap when line 8b holds interest on another borrower's Form 1098", () => {
    const { value, gap } = evaluate(
      base,
      withValue(MORTGAGE_KEYS.interestOnOtherPersonsForm1098, true),
    );
    expect(gap("line.8b_seller_name_address")).toBe(SHARED_FORM_1098_GAP);
    expect(value("line.8b_mortgage_interest_not_form1098")).toBe(15170);
    expect(value("line.17_total_itemized_deductions")).toBe(32750);
  });
});
