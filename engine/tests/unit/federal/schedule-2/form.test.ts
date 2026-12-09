/*
 * Schedule 2 on a whole return: the lines that read facts only (line 4's boxes,
 * 13, 14, 15, 17a's "8882", 17g to 17k, 17m, 17o, 17z), who files, what waits,
 * and the lines that are blank with no sending form. The synthetic nesta
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_TAX_KEYS,
  SELF_EMPLOYMENT_TAX_KEYS,
  makeNonemployeeCompensationFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { nestaScenario as base } from "../../../scenarios/synthetic/nesta/index.js";

const isAdditionalTax = (fact: TaxFactRow) => fact.key.startsWith("additional_taxes.");
const isSelfEmploymentAnswer = (fact: TaxFactRow) => fact.key.startsWith("self_employment.");
const HALVARD = makeW2FactKey("halvard");
const halvard = base.facts.find((fact) => fact.key === HALVARD)!;
const halvardW2 = halvard.value as W2FactValue;

/* Nesta without her stated additional taxes, her Form 4361 and her W-2 box 12 codes. */
const plainFacts = base.facts
  .filter((fact) => !isAdditionalTax(fact) && !isSelfEmploymentAnswer(fact))
  .map((fact) => (fact.key === HALVARD ? { ...fact, value: { ...halvardW2, box12: [] } } : fact));

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...halvard,
  id: `f-${key}`,
  category,
  key,
  value,
});
const stated = (key: string, value: unknown) => row("other", key, value);
const seAnswer = (key: string, value: unknown) => row("self_employment", key, value);
const withCodes = (box12: W2FactValue["box12"]): TaxFactRow[] =>
  plainFacts.map((fact) =>
    fact.key === HALVARD ? { ...fact, value: { ...halvardW2, box12 } } : fact,
  );

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-2-test", taxYear: base.taxYear },
    facts,
    decisions,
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
  const line = (id: string) => value("schedule-2", id);
  const isGap = (id: string) =>
    (field("schedule-2", id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  return { files, field, value, line, isGap, pending: pendingInputs(result) };
}

const LINE_4 = "0.line.4_self_employment_tax";
const BOX_4361 = "0.line.4_se_tax_exemption_4361";
const BOX_4029 = "0.line.4_se_tax_exemption_4029";
const BOX_OTHER = "0.line.4_se_tax_exemption_other";
const BOX_OTHER_TEXT = "0.line.4_se_tax_exemption_other_form_number";
const LINE_13 = "0.line.13_uncollected_ss_medicare_rrta_tax_w2";
const LINE_17A = "1.line.17a_recapture_other_credits_amount";
const LINE_17A_TEXT = "1.line.17a_recapture_other_credits_description";
const LINE_17H = "1.line.17h_income_nonqualified_deferred_compensation_409a";
const LINE_17K = "1.line.17k_golden_parachute_payments";
const LINE_17O = "1.line.17o_tax_non_effectively_connected_income_nonresident_alien";
const LINE_17Z = "1.line.17z_other_taxes_amount";
const LINE_17Z_TEXT = "1.line.17z_other_taxes_description";
const LINE_18 = "1.line.18_total_additional_taxes";
const LINE_21 = "1.line.21_total_other_taxes";

const NEW_LINES = [
  BOX_4361,
  BOX_4029,
  BOX_OTHER,
  BOX_OTHER_TEXT,
  LINE_13,
  "0.line.14_interest_tax_installment_residential_lots",
  "0.line.15_interest_deferred_tax_installment_sales",
  LINE_17A,
  "1.line.17g_recapture_charitable_contribution_fractional_interest",
  LINE_17H,
  "1.line.17i_compensation_nonqualified_deferred_compensation_457a",
  "1.line.17j_section_72m5_excess_benefits_tax",
  LINE_17K,
  "1.line.17m_excise_tax_insider_stock_compensation_expatriated_corp",
  LINE_17O,
  LINE_17Z,
  "1.line.17e_additional_tax_archer_msa_distributions",
  "1.line.17n_lookback_interest_section_167g_460b",
  "1.line.17p_interest_form8621_line16f_section_1291_fund",
  "1.line.20_section_965_net_tax_liability_installment",
];

describe("no facts, nothing changes", () => {
  const run = evaluate(plainFacts);
  it("every newly ruled line is blank, none is a gap", () => {
    for (const id of NEW_LINES) {
      expect(run.isGap(id)).toBe(false);
      expect(run.line(id)).toBeUndefined();
    }
  });
  it("line 21 is line 11 alone, and Form 1040 line 23 takes it", () => {
    expect(run.line(LINE_21)).toBe(1_890);
    expect(run.value("form-1040", "line.23")).toBe(1_890);
  });
});

describe("the nesta return", () => {
  const run = evaluate(base.facts);
  it("line 18 adds 17a, 17g to 17m and 17z; line 21 adds 11, 13, 14, 15 and 18", () => {
    expect(run.line(LINE_17A)).toBe(2_400);
    expect(run.line(LINE_17A_TEXT)).toBe("8882");
    expect(run.line(LINE_17Z)).toBe(400);
    expect(run.line(LINE_17Z_TEXT)).toBe("Section 1260(b) interest");
    expect(run.line(LINE_18)).toBe(2_400 + 7_100 + 4_180 + 5_350 + 800 + 4_000 + 10_000 + 400);
    expect(run.line(LINE_21)).toBe(1_890 + 149 + 412 + 33_075 + 34_230);
    expect(run.value("form-1040", "line.23")).toBe(69_756);
  });
  it("names the filer in the header", () => {
    expect(run.line("0.header.taxpayer_name")).toBe("Nesta Corravel");
  });
});

describe("who files", () => {
  it("line 13 alone files Schedule 2", () => {
    const run = evaluate(
      withCodes([
        { code: "A", amount: 310 },
        { code: "B", amount: 72.5 },
      ]),
    );
    expect(run.files("schedule-2")).toBe(true);
    expect(run.line(LINE_13)).toBe(383);
  });
  it("the decision false keeps it off", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_schedule_2", false)];
    expect(evaluate(base.facts, decisions).files("schedule-2")).toBe(false);
  });
});

describe("line 17h waits for the section 409A interest", () => {
  it("code Z without the interest: the line is blank and the answer is asked", () => {
    const run = evaluate(withCodes([{ code: "Z", amount: 15_000 }]));
    expect(run.files("schedule-2")).toBe(true);
    expect(run.line(LINE_17H)).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(ADDITIONAL_TAX_KEYS.section409AInterest);
  });
  it("Form 1099-MISC box 15 counts with code Z", () => {
    const misc = row("other", "account.lakeview.misc", {
      payerName: "Lakeview Trust",
      box15: 5_000,
    });
    const run = evaluate([
      ...withCodes([{ code: "Z", amount: 15_000 }]),
      misc,
      stated(ADDITIONAL_TAX_KEYS.section409AInterest, 0),
    ]);
    expect(run.line(LINE_17H)).toBe(4_000);
  });
});

describe("line 17k from Form 1099-NEC box 3", () => {
  it("20% of the excess parachute payment, added to W-2 code K", () => {
    const nec = row("self_employment", makeNonemployeeCompensationFactKey("orrin", "1"), {
      payerName: "Orrin Board Services",
      box3: 12_500,
    });
    const run = evaluate([...withCodes([{ code: "K", amount: 4_000 }]), nec]);
    expect(run.line(LINE_17K)).toBe(4_000 + 2_500);
  });
});

describe("lines 17a and 17z list stated amounts", () => {
  it('17a lists the childcare facilities recapture as "8882"', () => {
    const run = evaluate([
      ...plainFacts,
      stated(ADDITIONAL_TAX_KEYS.childcareFacilityRecapture, 2_400.4),
    ]);
    expect(run.line(LINE_17A)).toBe(2_400);
    expect(run.line(LINE_17A_TEXT)).toBe("8882");
    expect(run.line(LINE_18)).toBe(2_400);
  });
  it("17z lists each stated tax with its type", () => {
    const taxes = [
      { type: "Section 1291 tax on excess distribution", amount: 310 },
      { type: "Other tax", amount: 90 },
    ];
    const run = evaluate([...plainFacts, stated(ADDITIONAL_TAX_KEYS.otherTaxes, taxes)]);
    expect(run.line(LINE_17Z)).toBe(400);
    expect(run.line(LINE_17Z_TEXT)).toBe("Section 1291 tax on excess distribution; Other tax");
  });
  it("17o: the Schedule NEC tax of a nonresident part of the year", () => {
    const income = [{ description: "dividends", amount: 2_000, rate: 0.3 }];
    const run = evaluate([...plainFacts, stated(ADDITIONAL_TAX_KEYS.nonresidentIncome, income)]);
    expect(run.line(LINE_17O)).toBe(600);
  });
});

describe("line 4's boxes", () => {
  it("Form 4029: Schedule SE does not file and box 2 is checked", () => {
    const run = evaluate([
      ...plainFacts,
      seAnswer(SELF_EMPLOYMENT_TAX_KEYS.form4029Approved, true),
    ]);
    expect(run.files("schedule-se")).toBe(false);
    expect(run.line(BOX_4029)).toBe(true);
    expect(run.line(LINE_4)).toBeUndefined();
  });
  it('a social security agreement: box 3 with "EAS"', () => {
    const run = evaluate([
      ...plainFacts,
      seAnswer(SELF_EMPLOYMENT_TAX_KEYS.socialSecurityAgreementExempt, true),
    ]);
    expect(run.line(BOX_OTHER)).toBe(true);
    expect(run.line(BOX_OTHER_TEXT)).toBe("EAS");
  });
  it('a notary with no other self-employment income: box 3 with "EN"', () => {
    const run = evaluate([...plainFacts, seAnswer(SELF_EMPLOYMENT_TAX_KEYS.notaryNetProfit, 300)]);
    expect(run.line(BOX_OTHER_TEXT)).toBe("EN");
    expect(run.isGap(LINE_4)).toBe(false);
  });
  it("a Form 4361 next to a filed Schedule SE: box 1 blank", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_schedule_se", true)];
    expect(evaluate(base.facts, decisions).line(BOX_4361)).toBeUndefined();
  });
  it("a notary next to a filed Schedule SE: lines 4 and 21 are gaps", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_schedule_se", true)];
    const run = evaluate(
      [...plainFacts, seAnswer(SELF_EMPLOYMENT_TAX_KEYS.notaryNetProfit, 1_250)],
      decisions,
    );
    expect(run.line(BOX_OTHER_TEXT)).toBe("EN 1,250");
    expect(run.isGap(LINE_4)).toBe(true);
    expect(run.isGap(LINE_21)).toBe(true);
  });
});

describe("Form 8874: a 2025 recapture event", () => {
  const harborInvestment = (owner: "taxpayer" | "spouse") =>
    row("other", "new_markets_investment.harbor", {
      owner,
      notice: {
        box1CdeName: "Harbor CDE",
        box2CdeEin: "00-0006385",
        box7InvestmentDate: "2021-05-03",
        box8Amount: 100_000,
      },
      cdeAddress: "1 Harbor Way, Austin, TX 78701",
      passive: false,
      recaptureEventOn: "2025-06-30",
    });

  it("line 17a is a gap (NMCR is not figured)", () => {
    const run = evaluate([...plainFacts, harborInvestment("taxpayer")]);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.isGap(LINE_17A)).toBe(true);
  });

  it("excludes a spouse's recaptured investment on a non-joint return", () => {
    const noOwnSchedule2 = plainFacts
      .filter((fact) => fact.key !== makeW2FactKey("riverside"))
      .map((fact) =>
        fact.key === HALVARD
          ? {
              ...fact,
              value: { ...halvardW2, box1: 100_000, box5: 100_000, box6: 1_450, box12: [] },
            }
          : fact,
      );
    const run = evaluate([...noOwnSchedule2, harborInvestment("spouse")]);
    expect(run.files("schedule-2")).toBe(false);
    expect(run.isGap(LINE_17A)).toBe(false);
    expect(run.line(LINE_17A)).toBeUndefined();
    expect(run.value("form-1040", "line.23")).toBeUndefined();
  });

  it("includes a spouse's recaptured investment on a joint return", () => {
    const jointDecisions = base.decisions.map((entry) =>
      entry.decisionKey === "decisions.scope.filing_status"
        ? { ...entry, decision: "married_filing_jointly" }
        : entry,
    );
    const run = evaluate([...plainFacts, harborInvestment("spouse")], jointDecisions);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.isGap(LINE_17A)).toBe(true);
  });
});
