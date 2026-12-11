/*
 * Law audit findings of Form 4835 (docs/law-audit/forms/4835.md).
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  makeFarmRentalFactKey,
  type FarmRentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { jasinScenario as base } from "../../../scenarios/synthetic/jasin/index.js";

const limitAnswers = (value: Record<string, unknown>): TaxFactRow => ({
  ...base.facts[0]!,
  id: "f-business-interest",
  category: "other",
  key: BUSINESS_INTEREST_LIMIT_KEY,
  value,
});

function run(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-4835-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result as
      { ok?: boolean; value?: unknown; unsupported?: boolean } | undefined;
  return {
    field,
    missing: (formId: string) => result.forms.get(formId)?.missingInputs ?? [],
  };
}

const LINE_19A = "0.line.19a_mortgage_interest";
const LINE_19B = "0.line.19b_other_interest";
const FARM_KEY = makeFarmRentalFactKey("thornbury-section");
const LINE_32 = "0.line.32_net_farm_rental_income_loss";

describe("4835-F2: lines 19a and 19b under the business interest limit (section 163(j))", () => {
  /*
   * "Your interest expense could be limited. See the Instructions for Form
   * 8990" (irs-4835-inst-2025::sec::lines-19a-and-19b::b01). A taxpayer above
   * the gross receipts test whose farm rental is not outside the limit: the
   * $3,600 and $400 of interest are not deducted in full with no word.
   */
  const subject = limitAnswers({
    averageAnnualGrossReceipts: 40_000_000,
    taxShelter: false,
    rentalsAndFarmsOutsideLimit: false,
  });

  it("deducts all of it when 30% of adjusted taxable income covers it", () => {
    const { field } = run([...base.facts, subject]);
    // Line 22: line 32's $21,812, the $4,000 of interest and line 12's $4,200, $30,012; 30% is $9,004.
    expect(field("form-8990", "0.line.22_adjusted_taxable_income")?.value).toBe(30_012);
    expect(field("form-4835", LINE_19A)?.value).toBe(3600);
    expect(field("form-4835", LINE_32)?.value).toBe(21_812);
  });

  /*
   * $10,000 more mortgage interest: line 22 stays $30,012 (the interest is added
   * back), line 5 is $14,000, and line 31 disallows $4,996, split in proportion
   * to lines 19a and 19b (irs-8990-inst-2025::sec::line-30::b02): $4,853 and $143.
   */
  it("deducts only what Form 8990 allows on lines 19a and 19b", () => {
    const more = base.facts.map((fact) =>
      fact.key === FARM_KEY
        ? {
            ...fact,
            value: {
              ...(fact.value as FarmRentalFactValue),
              expenses: {
                ...(fact.value as FarmRentalFactValue).expenses,
                mortgageInterest: 13_600,
              },
            },
          }
        : fact,
    );
    const { field } = run([...more, subject]);
    expect(field("form-8990", "1.line.31_disallowed_business_interest_expense")?.value).toBe(4_996);
    expect(field("form-4835", LINE_19A)?.value).toBe(8_747);
    expect(field("form-4835", LINE_19B)?.value).toBe(257);
    expect(field("form-4835", LINE_32)?.value).toBe(16_808);
  });

  it("deducts all of it for a farm rental the answers name as an electing farming business", () => {
    const excepted = limitAnswers({
      averageAnnualGrossReceipts: 40_000_000,
      taxShelter: false,
      rentalsAndFarmsOutsideLimit: false,
      exceptedBusinessKeys: [FARM_KEY],
    });
    const { field } = run([...base.facts, excepted]);
    expect(field("form-4835", LINE_19A)?.value).toBe(3600);
    expect(field("form-8990", "0.line.1_current_year_business_interest")?.value).toBeUndefined();
  });

  it("waits on the Form 8990 answers while they are open", () => {
    const open = limitAnswers({ averageAnnualGrossReceipts: 40_000_000, taxShelter: false });
    const { missing } = run([...base.facts, open]);
    expect(missing("form-4835")).toContain(BUSINESS_INTEREST_LIMIT_KEY);
  });

  it("deducts the interest of a small business taxpayer", () => {
    const { field } = run(base.facts);
    expect(field("form-4835", LINE_19A)?.value).toBe(3600);
  });
});
