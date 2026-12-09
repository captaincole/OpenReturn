/*
 * One California return with a credit of each of the six credit forms that
 * joined the Schedule P (540) chain together: FTB 3521 (172), FTB 3523 (183),
 * FTB 3554 (234), FTB 3814 (238), FTB 3835 (243) and FTB 3540 (240). The
 * return is alviarin's wages and tax with her own FTB 3540 facts taken out
 * (alviarin/README.md): Form 540 line 35 is $34,366 and the TMT $23,296.
 *
 * The order in each section (the DECISIONs in 3554/creditUsed.ts,
 * 3814/creditUsed.ts, 3835/creditUsed.ts, 3540/repealedCredits.ts and
 * 3801-cr/creditUsed.ts): Section A2 takes code 234 (five-year carryover),
 * code 238 (seven years), then FTB 3540's code 240; Section B2 takes code
 * 243, then the passive credits 183 and 172, the low-income housing credit
 * last. Each credit is a 2024 carryover, so no credit form computes a 2025
 * credit. The second case adds a credit of each of the four forms main had
 * in the chain (FTB 3503, 3547, 3548, 3592): ten credits do not fit the six
 * lines the engine fills, and each line names the gap.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AG_TRANSPORT_KEYS,
  CA_COLLEGE_ACCESS_KEYS,
  CA_CREDIT_RECAPTURE_KEYS,
  CA_DISABLED_ACCESS_KEYS,
  CA_FRESH_FRUIT_KEYS,
  CA_HISTORIC_REHAB_KEYS,
  CA_LOW_INCOME_HOUSING_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  CA_RESEARCH_CREDIT_KEYS,
  makeCaRepealedCreditCarryoverFactKey,
  makeOtherStateTaxFactKey,
  type CaHistoricRehabAllocationFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { alviarinScenario as base } from "../../../../scenarios/synthetic/alviarin/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

/* Alviarin's wages and identity, without her FTB 3540 carryovers and recaptures. */
const wagesOnly = base.facts.filter(
  (fact) =>
    !fact.key.startsWith("ca_repealed_credit.") && !fact.key.startsWith("ca_credit_recapture."),
);

/* A K-1 allocation of 0 for 2025: FTB 3835 needs it for its carryover and recapture. */
const HISTORIC_K1: CaHistoricRehabAllocationFactValue = {
  confirmationNumber: "SHRTC-25-0990",
  generatedBy: "pass_through_entity",
  entityName: "Mission Adobe Partners LLC",
  entityIdType: "fein",
  entityId: "123409990",
  currentYearCredit: 0,
  qualifiedResidence: false,
};

/* One credit of each of the six forms, the three recaptures and Massachusetts tax. */
const SIX_FORMS: TaxFactRow[] = [
  row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 1000),
  row("other", CA_NEW_EMPLOYMENT_KEYS.recapture, 400),
  row("other", CA_FRESH_FRUIT_KEYS.carryover, 1500),
  row("state_local_tax", makeCaRepealedCreditCarryoverFactKey("240"), 2000),
  row("state_local_tax", CA_CREDIT_RECAPTURE_KEYS.environmental, {
    totalCreditClaimed: 20000,
    yearsRemaining: 2,
  }),
  row("state_local_tax", CA_HISTORIC_REHAB_KEYS.allocation, HISTORIC_K1),
  row("other", CA_HISTORIC_REHAB_KEYS.carryover, 3000),
  row("state_local_tax", CA_HISTORIC_REHAB_KEYS.recapture, {
    event: "disposition",
    creditAllowed: 5000,
    placedInService: "2022-03-01",
    eventDate: "2025-06-15",
  }),
  row("other", CA_RESEARCH_CREDIT_KEYS.carryover, 2500),
  row("other", CA_LOW_INCOME_HOUSING_KEYS.carryover, 4000),
  row("state_local_tax", makeOtherStateTaxFactKey("ma"), {
    state: "MA",
    items: [{ description: "Wages", californiaAmount: 20000, otherStateAmount: 20000 }],
    taxPaid: 1000,
    otherStateAdjustedGrossIncome: 20000,
  }),
];

/* A credit of each of the four forms main had in the chain. */
const MAIN_FORMS: TaxFactRow[] = [
  row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 600),
  row("other", CA_AG_TRANSPORT_KEYS.carryover, 700),
  row("other", CA_AG_TRANSPORT_KEYS.costs, {
    method: "actual",
    actualCosts: 0,
    deductedOn: "not_deducted",
  }),
  row("other", CA_DISABLED_ACCESS_KEYS.carryover, 100),
  row("other", CA_COLLEGE_ACCESS_KEYS.carryover, 800),
];

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "credit-chain-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const columns = (page: 2 | 3, line: number) =>
    ["credit_code", "credit_amount_col_a", "credit_used_col_b", "tax_balance_col_c"].map((column) =>
      value("schedule-p", `${page}.part3.${line}_${column}`),
    );
  return { value, gap, files, columns };
}

describe("the six credit forms on one return", () => {
  const run = evaluate([...wagesOnly, ...SIX_FORMS]);

  it("files each credit form and Schedule P (540)", () => {
    for (const formId of [
      "form-3521",
      "form-3523",
      "form-3554",
      "form-3814",
      "form-3835",
      "form-3540",
      "schedule-p",
      "schedule-s",
    ]) {
      expect(run.files(formId)).toBe(true);
    }
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(34366);
  });

  it("Section A2: code 234, then 238, then 240, each up to the tax over TMT", () => {
    // Line 3: 34,366 − 23,296 TMT = 11,070. Each line uses its whole credit.
    expect(run.columns(2, 6)).toEqual(["234", 1000, 1000, 10070]); // 11,070 − 1,000
    expect(run.columns(2, 7)).toEqual(["238", 1500, 1500, 8570]); // 10,070 − 1,500
    expect(run.columns(2, 8)).toEqual(["240", 2000, 2000, 6570]); // 8,570 − 2,000
  });

  it("Section B2: code 243, then the passive 183 and 172, from line 11", () => {
    /*
     * Line 11: TMT 23,296 + line 8 column (c) 6,570 = 29,866. Section B2 can go below TMT.
     * FTB 3835 line 3: $3,000 carryover less 40% disposition recapture (IRC 50(a)(5), 3835-F2) = 1,800.
     */
    expect(run.columns(3, 16)).toEqual(["243", 1800, 1800, 28066]); // 29,866 − 1,800
    expect(run.columns(3, 17)).toEqual(["183", 2500, 2500, 25566]); // 28,066 − 2,500
    expect(run.columns(3, 18)).toEqual(["172", 4000, 4000, 21566]); // 25,566 − 4,000
  });

  it("Schedule S line 2 takes each credit out once", () => {
    // 34,366 − (1,000 + 1,500 + 2,000 + 1,800 + 2,500 + 4,000) = 21,566.
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(21566);
    // Line 5: 20,000 ÷ 410,000 = 0.0488; line 6: 21,566 × 0.0488 = 1,052.42, so 1,052.
    expect(run.value("schedule-s", "0.line.5_california_income_ratio")).toBe("0.0488");
    expect(run.value("schedule-s", "0.line.6_california_tax_on_double_taxed_income")).toBe(1052);
    // Line 12: the smaller of line 6 (1,052) and line 11 (1,000).
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBe(1000);
  });

  it("Form 540 lines 43 to 45 and 48: seven credits go to line 45", () => {
    // More than two credits: lines 43 and 44 stay blank.
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.44_credit_amount")).toBeUndefined();
    // 1,000 + 1,500 + 2,000 + 1,800 + 2,500 + 4,000 + 1,000 (line 20, the other state credit).
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(13800);
    expect(run.value("form-540", "line.47_total_credits")).toBe(13800);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(20566); // 34,366 − 13,800
  });

  it("Form 540 line 63 adds the FTB 3554, FTB 3835 and FTB 3540 recaptures", () => {
    // FTB 3835 line 7: 39 months in service, 40% of $5,000.
    expect(run.value("form-3835", "0.line.7_credit_recapture")).toBe(2000);
    // FTB 3540 line 2b: $20,000 × 2 ÷ 5.
    expect(run.value("form-3540", "0.line.2b_environmental_recapture_amount_col_c")).toBe(8000);
    // 400 (FTB 3554 line 27) + 2,000 + 8,000.
    expect(run.value("form-540", "line.63_other_taxes_credit_recapture")).toBe(10400);
    expect(run.value("form-540", "line.64_total_tax")).toBe(30966); // 20,566 + 10,400
  });
});

describe("the six credit forms next to the four credits of main", () => {
  const run = evaluate([...wagesOnly, ...SIX_FORMS, ...MAIN_FORMS]);

  it("Section A2 has five credits for four lines, and names the gap", () => {
    // 234, 238, 205, 204 and 240: the form has lines 6 to 9.
    for (const line of [6, 7, 8, 9]) {
      expect(run.gap("schedule-p", `2.part3.${line}_credit_used_col_b`)).toContain(
        "more Section A2 credits than lines 6 to 9 hold",
      );
    }
  });

  it("Section B2 has five credits for four lines, and names the gap", () => {
    // 235, 243, 213, 183 and 172: the form has lines 16 to 19.
    for (const line of [16, 17, 18, 19]) {
      expect(run.gap("schedule-p", `3.part3.${line}_credit_used_col_b`)).toContain(
        "more Section B2 credits than lines 16 to 19 hold",
      );
    }
  });

  it("Form 540 lines 43 to 45 and 48 and Schedule S line 2 carry the gap, not a number", () => {
    for (const id of [
      "line.43_credit_amount",
      "line.44_credit_amount",
      "line.45_schedule_p_credits",
      "line.48_tax_after_credits",
    ]) {
      expect(run.gap("form-540", id)).toBeDefined();
    }
    expect(run.gap("schedule-s", "0.line.2_california_tax_liability")).toBeDefined();
  });

  it("Form 540 line 63 does not read the credits, so it is the same", () => {
    expect(run.value("form-540", "line.63_other_taxes_credit_recapture")).toBe(10400);
  });
});
