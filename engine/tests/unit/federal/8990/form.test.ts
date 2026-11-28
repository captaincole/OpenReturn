/*
 * Form 8990 on a whole return: who files, the limit's effect on Schedule C
 * lines 16a and 16b both ways, the partner who is not subject to the limit,
 * and the cases the engine leaves as a gap. The synthetic colinda scenario is
 * the base: a leasing business above the gross receipts test.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  makeRentalFactKey,
  type BusinessInterestLimitFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { MESQUITE_K1_KEY } from "../../../scenarios/synthetic/colinda/facts.js";
import { colindaScenario as base } from "../../../scenarios/synthetic/colinda/index.js";

const answersRow = base.facts.find((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY)!;
const baseAnswers = answersRow.value as BusinessInterestLimitFactValue;
const isK1 = (fact: TaxFactRow) => fact.category === "k1";

const withAnswers = (answers: Partial<BusinessInterestLimitFactValue>): TaxFactRow => ({
  ...answersRow,
  value: { ...baseAnswers, ...answers },
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8990-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const missing = (result.filingInfo.missingInputs ?? {})["form-8990"] ?? [];
  return { files, field, value, missing };
}

const others = base.facts.filter((fact) => fact.key !== BUSINESS_INTEREST_LIMIT_KEY);
const noK1s = (facts: TaxFactRow[]) => facts.filter((fact) => !isK1(fact));
const LINE_30 = "1.line.30_allowed_interest_expense_deduction";
const LINE_31 = "1.line.31_disallowed_business_interest_expense";

const smaller = (facts: TaxFactRow[]) =>
  facts.map((fact) =>
    fact.key === "business.ashgrove-fleet-leasing"
      ? { ...fact, value: { ...(fact.value as object), grossReceipts: 3200000 } }
      : fact,
  );

describe("no Form 8990 facts: nothing changes", () => {
  it("does not file, and Schedule C deducts the stated interest", () => {
    const { files, value } = evaluate(smaller(noK1s(others)));
    expect(files("form-8990")).toBe(false);
    expect(value("schedule-c", "0.line.16a")).toBe(1200000);
    expect(value("schedule-c", "0.line.16b")).toBe(4800000);
  });
});

describe("who files (irs-8990-inst-2025::sec::who-must-file::b01, ::b02)", () => {
  it("files for a business above $31 million with no answers yet, and asks for them", () => {
    const { files, missing, value } = evaluate(noK1s(others));
    // The base business has $32 million of 2025 receipts: the form files and waits on the answers.
    expect(files("form-8990")).toBe(true);
    expect(missing).toContain(BUSINESS_INTEREST_LIMIT_KEY);
    expect(value("schedule-c", "0.line.16a")).toBeUndefined();
  });

  it("a small business taxpayer with business interest and no partnership files nothing", () => {
    const { files, value } = evaluate([
      ...noK1s(others),
      withAnswers({ averageAnnualGrossReceipts: 31000000 }),
    ]);
    expect(files("form-8990")).toBe(false);
    expect(value("schedule-c", "0.line.16b")).toBe(4800000);
  });

  it("a small business taxpayer files for a partnership's excess business interest expense", () => {
    const { files, value, field } = evaluate([
      ...others,
      withAnswers({ averageAnnualGrossReceipts: 20000000, priorYearCarryforward: undefined }),
    ]);
    expect(files("form-8990")).toBe(true);
    // Not subject: Part I is blank but line 30, Schedule A line 44 column (h) (part-i::b05).
    expect(value("form-8990", "0.line.1_current_year_business_interest")).toBeUndefined();
    expect(field("form-8990", "0.line.22_adjusted_taxable_income")?.ok).toBe(false);
    expect(value("form-8990", LINE_30)).toBe(0);
    expect(value("form-8990", "2.line.43_partnership_row1_excess_expense_carryforward_col_i")).toBe(
      150000,
    );
    // Schedule B and line 44 columns (f) and (g) are for a taxpayer subject to the limit.
    expect(value("form-8990", "2.line.45_s_corp_row1_name_col_a")).toBeUndefined();
    expect(
      value("form-8990", "2.line.44_partnership_total_current_excess_taxable_income_col_f"),
    ).toBeUndefined();
    expect(value("schedule-c", "0.line.16b")).toBe(4800000);
  });
});

describe("the effect on Schedule C (irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02)", () => {
  it("takes the disallowed interest off lines 16a and 16b in proportion", () => {
    const { value } = evaluate(base.facts);
    expect(value("form-8990", LINE_31)).toBe(1136135);
    // $400,000 of the carryforward first, then $736,135 of this year's interest: 1.2 to 4.2.
    expect(value("schedule-c", "0.line.16a")).toBe(1200000 - 163586);
    expect(value("schedule-c", "0.line.16b")).toBe(4800000 - 572549);
  });

  it("puts the allowed part of last year's carryforward on line 16b", () => {
    // Receipts of $60 million leave room under the limit for all of the interest and the carryforward.
    const rich = evaluate(
      [
        ...noK1s(others),
        withAnswers({ passThroughsSubjectToLimit: undefined, priorYearCarryforward: 100000 }),
      ].map((fact) =>
        fact.key === "business.ashgrove-fleet-leasing"
          ? { ...fact, value: { ...(fact.value as object), grossReceipts: 60000000 } }
          : fact,
      ),
    );
    expect(rich.value("form-8990", LINE_31)).toBe(0);
    expect(rich.value("schedule-c", "0.line.16a")).toBe(1200000);
    expect(rich.value("schedule-c", "0.line.16b")).toBe(4900000);
  });

  it("waits for the business that deducts an allowed carryforward", () => {
    const rich = evaluate(
      [
        ...noK1s(others),
        withAnswers({
          passThroughsSubjectToLimit: undefined,
          priorYearCarryforward: 100000,
          carryforwardBusinessKey: undefined,
        }),
      ].map((fact) =>
        fact.key === "business.ashgrove-fleet-leasing"
          ? { ...fact, value: { ...(fact.value as object), grossReceipts: 60000000 } }
          : fact,
      ),
    );
    expect(rich.missing).toContain(BUSINESS_INTEREST_LIMIT_KEY);
    expect(rich.value("schedule-c", "0.line.16b")).toBeUndefined();
  });
});

describe("gaps", () => {
  const rental: TaxFactRow = {
    ...answersRow,
    id: "f-rental",
    category: "rental",
    key: makeRentalFactKey("yard"),
    value: {
      propertyType: "commercial",
      address: { street: "1 Yard Road", city: "Amarillo", state: "TX", zip: "79118" },
      fairRentalDays: 365,
      personalUseDays: 0,
      rentsReceived: 12000,
    },
  };

  it("a rental under the limit stops Form 8990 and Schedule C's interest with a named gap", () => {
    const { field } = evaluate([
      ...others,
      withAnswers({ rentalsAndFarmsOutsideLimit: false }),
      rental,
    ]);
    const line16a = field("schedule-c", "0.line.16a");
    expect(line16a?.ok).toBe(false);
    expect((line16a as { reason?: string }).reason).toContain("rental or farm");
    expect(field("form-8990", LINE_30)?.ok).toBe(false);
  });

  it("asks whether the rentals are outside the limit", () => {
    const { missing, value } = evaluate([...others, withAnswers({}), rental]);
    expect(missing).toContain(BUSINESS_INTEREST_LIMIT_KEY);
    expect(value("schedule-c", "0.line.16a")).toBeUndefined();
  });

  it("an amount treated as paid this year is a gap on the partnership's Schedule E row", () => {
    const carried = [
      ...(baseAnswers.partnershipCarryforwards ?? []),
      { k1Key: MESQUITE_K1_KEY, amount: 30000 },
    ];
    const { value, field } = evaluate([
      ...others,
      withAnswers({ partnershipCarryforwards: carried }),
    ]);
    expect(value("form-8990", "0.line.3_partner_excess_interest_expense")).toBe(30000);
    expect(value("form-8990", "2.line.43_partnership_row2_excess_expense_treated_paid_col_h")).toBe(
      30000,
    );
    const row = field("schedule-e", "1.line.28_row_b_col_k_nonpassive_income");
    expect(row?.ok).toBe(false);
  });

  it("Section II prints only when the return is tentative taxable income", () => {
    const { field } = evaluate(base.facts);
    expect(field("form-8990", "0.line.6_tentative_taxable_income")?.ok).toBe(false);
    expect(field("form-8990", "0.line.8_interest_expense_not_passthrough")?.ok).toBe(true);
  });
});
