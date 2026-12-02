/*
 * Form 6251 Part I lines 2b to 3 evaluated from facts, starting from the ulin
 * scenario (tests/scenarios/synthetic/ulin/README.md) and changing a few facts:
 * the stated adjustments, the gaps that reach line 4 and Schedule 2 line 2, the
 * trust K-1 box 12 codes, the answers a line waits on, and the published
 * examples whose arithmetic the taxpayer states (line 2k's ISO sales, line 3's
 * section 179 related adjustment).
 */

import { describe, expect, it } from "vitest";
import {
  AMT_ADJUSTMENT_KEYS,
  makeGovernmentPaymentsFactKey,
  makeTrustK1FactKey,
  STATE_REFUND_KEYS,
  type TrustK1FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { ulinScenario as base } from "../../../scenarios/synthetic/ulin/index.js";

type Changes = Record<string, unknown>;

const TRUST_KEY = makeTrustK1FactKey("marrowfield-heritage-trust");
const isAmtAdjustment = (fact: TaxFactRow) => fact.key.startsWith("amt.");

/* base's facts with each changed key's value replaced (or added), and the dropped facts left out. */
function facts(changes: Changes, drop: (fact: TaxFactRow) => boolean = () => false): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !drop(fact))
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  const added = Object.entries(changes)
    .filter(([key]) => !kept.some((fact) => fact.key === key))
    .map(([key, value]) => ({ ...kept[0]!, id: `f-${key}`, category: "other", key, value }));
  return [...kept, ...added];
}

function evaluate(factRows: TaxFactRow[], decisionRows: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: base.name, taxYear: base.taxYear },
    facts: factRows,
    decisions: decisionRows,
  });
  /* The value, "gap" for an engine gap, undefined for a blank line. */
  const line = (fieldId: string): unknown => {
    const formId = fieldId.startsWith("form-1040.") ? "form-1040" : fieldId.split(".")[0]!;
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    if (!field) return undefined;
    if (field.result.ok) return field.result.value;
    return field.result.unsupported ? "gap" : undefined;
  };
  return { result, line };
}

const partI = (short: string) => `form-6251.0.line.${short}`;
const P3 = (short: string) => `form-6251.1.line.${short}`;

const trustWith = (boxes: TrustK1FactValue["boxes"]): TrustK1FactValue => {
  const trust = base.facts.find((fact) => fact.key === TRUST_KEY)!.value as TrustK1FactValue;
  return { ...trust, boxes };
};

describe("Form 6251 Part I, no stated adjustments", () => {
  it("leaves lines 2b, 2d, 2f, 2k to 2t blank and line 3 blank without them", () => {
    const { line } = evaluate(facts({}, isAmtAdjustment));
    for (const short of [
      "2b_tax_refund",
      "2d_depletion",
      "2f_alternative_tax_nol_deduction",
      "2k_disposition_of_property",
      "2l_post_1986_depreciation",
      "2m_passive_activities",
      "2n_loss_limitations",
      "2o_circulation_costs",
      "2p_long_term_contracts",
      "2q_mining_costs",
      "2r_research_experimental_costs",
      "2s_pre_1987_installment_sales",
      "2t_intangible_drilling_costs",
      "3_other_adjustments",
    ]) {
      expect(line(partI(short)), short).toBeUndefined();
    }
    // 164,100 + 1,400 (2a) + 9,000 (2e) + 6,000 (2g) + 4,200 (2j)
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe(184700);
    expect(line(partI("2h_qualified_small_business_stock"))).toBeUndefined();
  });
});

describe("Form 6251 Part I, stated adjustments", () => {
  it("line 2s enters the pre-1987 installment sale income as a negative amount", () => {
    const { line } = evaluate(facts({ [AMT_ADJUSTMENT_KEYS.pre1987InstallmentIncome]: 1500 }));
    expect(line(partI("2s_pre_1987_installment_sales"))).toBe(-1500);
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe(248550 - 1500);
  });

  it("published example: the two ISO sales of line 2k combine to −118,000", () => {
    // irs-6251-inst-2025::sec::line-2k-disposition-of-property::b03–b05: −65,000 and −53,000.
    const { line } = evaluate(
      facts({ [AMT_ADJUSTMENT_KEYS.dispositionOfProperty]: -65000 - 53000 }),
    );
    expect(line(partI("2k_disposition_of_property"))).toBe(-118000);
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe(248550 - 2800 - 118000);
  });

  it("published example: the section 179 related adjustment is −700 on line 3", () => {
    // irs-6251-inst-2025::sec::related-adjustments::b02–b03, with no houseboat interest.
    const { line } = evaluate(
      facts(
        { [AMT_ADJUSTMENT_KEYS.otherAdjustments]: -700 },
        (fact) => fact.key === AMT_ADJUSTMENT_KEYS.mortgageInterestNotQualified,
      ),
    );
    expect(line(partI("3_other_adjustments"))).toBe(-700);
  });

  it("line 3 takes the houseboat interest only from an itemizer", () => {
    const standard = base.decisions.map((row) =>
      row.decisionKey === "decisions.itemize_vs_standard" ? { ...row, decision: "standard" } : row,
    );
    const { line } = evaluate(base.facts, standard);
    expect(line(partI("3_other_adjustments"))).toBe(1100);
    expect(line(partI("2a_taxes_or_standard_deduction"))).toBe(15750);
  });

  it("line 2f limits the ATNOLD to 90% of lines 1b through 3 with line 2f as zero", () => {
    const { line } = evaluate(facts({ [AMT_ADJUSTMENT_KEYS.atnolCarryover]: 400000 }));
    // lines 1b to 3 without 2f: 248,550 + 7,500 = 256,050; 90% = 230,445
    expect(line(partI("2f_alternative_tax_nol_deduction"))).toBe(-230445);
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe(256050 - 230445);
  });

  it("line 2t applies the 40% limit to an independent producer's oil and gas preference", () => {
    const big = { excessIdc: 200000, grossIncome: 0, deductions: 200000 };
    const { line } = evaluate(facts({ [AMT_ADJUSTMENT_KEYS.oilGasWells]: big }));
    /*
     * others: 248,550 + 7,500 − 7,250 = 248,800; total 248,800 + 200,000 + 7,250 = 456,050;
     * 40% = 182,420; oil and gas 200,000 − 182,420 = 17,580; plus geothermal 7,250
     */
    expect(line(partI("2t_intangible_drilling_costs"))).toBe(17580 + 7250);
  });
});

describe("Form 6251 Part I, answers a line waits on", () => {
  it("line 2t and line 4 wait for the independent producer answer", () => {
    const { result, line } = evaluate(
      facts({}, (fact) => fact.key === AMT_ADJUSTMENT_KEYS.independentProducer),
    );
    expect(line(partI("2t_intangible_drilling_costs"))).toBeUndefined();
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBeUndefined();
    expect(pendingInputs(result).pendingFacts).toContain(AMT_ADJUSTMENT_KEYS.independentProducer);
  });

  it("geothermal wells alone need no producer answer", () => {
    const { result, line } = evaluate(
      facts({}, (fact) =>
        [AMT_ADJUSTMENT_KEYS.independentProducer, AMT_ADJUSTMENT_KEYS.oilGasWells].includes(
          fact.key as never,
        ),
      ),
    );
    expect(line(partI("2t_intangible_drilling_costs"))).toBe(7250);
    expect(pendingInputs(result).pendingFacts).not.toContain(
      AMT_ADJUSTMENT_KEYS.independentProducer,
    );
  });
});

describe("Form 6251 Part I gaps reach line 4 and Schedule 2", () => {
  it("a Form 1099-G box 2 refund: line 2b follows Schedule 1 line 1, and the AMT still computes", () => {
    const form1099G = {
      ...base.facts[0]!,
      id: "f-1099g",
      category: "other",
      key: makeGovernmentPaymentsFactKey("washington-dor", "1"),
      value: { payerName: "Washington Department of Revenue", box2: 300 },
    };
    /* The 2024 return took the standard deduction: "None of your refund is taxable" (irs-1040-inst-2025::sec::additional-income::b01). */
    const noDeduction2024 = {
      ...form1099G,
      id: "f-state-refund-2024",
      key: STATE_REFUND_KEYS.deductedIncomeTaxes2024,
      value: false,
    };
    const { line } = evaluate([...base.facts, form1099G, noDeduction2024]);
    /* Schedule 1 line 1 is blank, so line 1b holds no refund and line 2b takes none out. */
    expect(line("schedule-1.0.line.1")).toBeUndefined();
    expect(line(partI("2b_tax_refund"))).toBe(-600);
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe(248550);
    expect(line(partI("11_amt"))).toBe(9486);
    expect(line("schedule-2.0.line.2_alternative_minimum_tax")).toBe(9486);
  });

  it("a trust box 12 code G makes line 3 a gap (its line is on the trust's statement)", () => {
    const trust = trustWith([
      { box: "1", amount: 2500 },
      { box: "12", code: "A", amount: 4200 },
      { box: "12", code: "G", amount: 700 },
    ]);
    const { line } = evaluate(facts({ [TRUST_KEY]: trust }));
    expect(line(partI("2j_estates_and_trusts"))).toBe(4200);
    expect(line(partI("3_other_adjustments"))).toBe("gap");
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe("gap");
  });

  it("code J is for the 2026 Form 8801 and changes no 2025 line", () => {
    const trust = trustWith([
      { box: "1", amount: 2500 },
      { box: "12", code: "A", amount: 4200 },
    ]);
    const { line } = evaluate(facts({ [TRUST_KEY]: trust }));
    expect(line(partI("4_alternative_minimum_taxable_income"))).toBe(248550);
  });
});

describe("Form 6251 Part III gaps when the AMT gains differ", () => {
  const withDividends = (adjustment: number) =>
    facts({
      [AMT_ADJUSTMENT_KEYS.dispositionOfProperty]: adjustment,
      [TRUST_KEY]: trustWith([
        { box: "2a", amount: 3000 },
        { box: "2b", amount: 3000 },
        { box: "12", code: "A", amount: 4200 },
      ]),
    });

  it("qualified dividends with no line 2k amount take the regular worksheet", () => {
    const { line } = evaluate(withDividends(0));
    expect(line(P3("13_qualified_dividends_gain_amount"))).toBe(3000);
    expect(line(partI("7_tax_on_line_6"))).toEqual(expect.any(Number));
  });

  it("a line 2k amount makes lines 13 to 15 a gap (statement 1), and line 7", () => {
    const { line } = evaluate(withDividends(2800));
    expect(line(P3("13_qualified_dividends_gain_amount"))).toBe("gap");
    expect(line(P3("15_adjusted_net_capital_gain"))).toBe("gap");
    expect(line(partI("7_tax_on_line_6"))).toBe("gap");
    expect(line("schedule-2.0.line.2_alternative_minimum_tax")).toBe("gap");
  });

  it("a trust box 12 code B makes lines 13 to 15 a gap (statement 3)", () => {
    const trust = trustWith([
      { box: "2a", amount: 3000 },
      { box: "2b", amount: 3000 },
      { box: "12", code: "A", amount: 4200 },
      { box: "12", code: "B", amount: 400 },
    ]);
    const { line } = evaluate(
      facts({ [AMT_ADJUSTMENT_KEYS.dispositionOfProperty]: 0, [TRUST_KEY]: trust }),
    );
    expect(line(P3("13_qualified_dividends_gain_amount"))).toBe("gap");
  });
});
