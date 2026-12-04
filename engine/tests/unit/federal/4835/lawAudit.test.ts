/*
 * Law audit findings of Form 4835 (docs/law-audit/forms/4835.md).
 */

import { describe, expect, it } from "vitest";
import { BUSINESS_INTEREST_LIMIT_KEY } from "../../../../src/facts/index.js";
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
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)
      ?.result as { ok?: boolean; value?: unknown; unsupported?: boolean } | undefined;
  return {
    field,
    missing: (formId: string) => result.forms.get(formId)?.missingInputs ?? [],
  };
}

const LINE_19A = "0.line.19a_mortgage_interest";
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

  it("is a gap, not the whole interest", () => {
    const { field } = run([...base.facts, subject]);
    expect(field("form-4835", LINE_32)?.unsupported).toBe(true);
    expect(run(base.facts).field("form-4835", LINE_32)?.ok).toBe(true);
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
