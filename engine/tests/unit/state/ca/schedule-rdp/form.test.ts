/*
 * Schedule RDP on a whole return: who files, the answers it waits for, Form
 * 540 line 13 and Schedule CA (540) column A that take its line 27 and column
 * D, and the named gaps that stay (partnerCalifornia.test.ts has the lines the
 * partner's California amounts complete).
 * The synthetic annoura scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { bindingKind } from "../../../../../src/engine.js";
import {
  CA_FILING_STATUS_KEY,
  RDP_COMMUNITY_INCOME_SPLIT_KEY,
  RDP_PARTNER_RETURN_KEY,
  SPOUSE_KEYS,
  makeTraditionalIraFactKey,
  rdpAdjustmentKey,
  type RdpPartnerReturnValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { registerAllForms } from "../../../../../src/registry.js";
import catalog from "../../../../../src/state/ca/schedule-rdp/catalog.json";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { annouraScenario as base } from "../../../../scenarios/synthetic/annoura/index.js";
import { masemaScenario } from "../../../../scenarios/synthetic/masema/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withDecisions = (changes: Record<string, unknown>, from = base.decisions) =>
  from
    .filter((each) => !(each.decisionKey in changes))
    .concat(
      Object.entries(changes)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => decision(key, value)),
    );

const withoutFacts = (...keys: string[]) => base.facts.filter((fact) => !keys.includes(fact.key));

const partnerFact = (value: Partial<RdpPartnerReturnValue>): TaxFactRow => {
  const row = base.facts.find((fact) => fact.key === RDP_PARTNER_RETURN_KEY)!;
  return { ...row, value: { ...(row.value as RdpPartnerReturnValue), ...value } };
};

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-rdp-test", taxYear: base.taxYear },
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
  const gap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  return { files, value, gap, pending: pendingInputs(result) };
}

const LINE_27_D = "1.part1_section_c.27_federal_agi_col_d";

/* A separate return whose federal return already reports half of the community income (no Form 8958). */
const communitySplit: TaxFactRow = {
  ...base.facts[0]!,
  id: "f-community-split",
  key: RDP_COMMUNITY_INCOME_SPLIT_KEY,
  category: "other",
  value: true,
};

describe("Schedule RDP: who files", () => {
  it("files when the California status is married/RDP and the federal one single", () => {
    expect(evaluate().files("schedule-rdp")).toBe(true);
  });
  it("does not file when the California status is the federal one", () => {
    const run = evaluate(withoutFacts(CA_FILING_STATUS_KEY));
    expect(run.files("schedule-rdp")).toBe(false);
  });
  it("never files with a joint federal return, even by the explicit decision", () => {
    const run = evaluate(
      base.facts,
      withDecisions({
        "decisions.scope.filing_status": "married_filing_jointly",
        "decisions.scope.must_file_schedule_rdp": true,
      }),
    );
    expect(run.files("schedule-rdp")).toBe(false);
  });
  it("files by the explicit decision for a former RDP filing single: no column B", () => {
    const run = evaluate(
      withoutFacts(
        CA_FILING_STATUS_KEY,
        RDP_PARTNER_RETURN_KEY,
        rdpAdjustmentKey("b5"),
        rdpAdjustmentKey("c20"),
      ).concat(communitySplit),
      withDecisions({ "decisions.scope.must_file_schedule_rdp": true }),
    );
    expect(run.files("schedule-rdp")).toBe(true);
    expect(run.value("schedule-rdp", "0.part1_section_a.1a_w2_box_1_wages_col_b")).toBeUndefined();
    // Line 1h's stated -$4,800 is the only change from this filing's AGI.
    expect(run.value("schedule-rdp", LINE_27_D)).toBe(89347 - 4800);
    expect(run.value("form-540", "line.13_federal_agi")).toBe(89347 - 4800);
  });
  it("on a separate California return limits the capital loss to $1,500", () => {
    const separately = base.facts.map((fact) =>
      fact.key === CA_FILING_STATUS_KEY ? { ...fact, value: "married_filing_separately" } : fact,
    );
    const run = evaluate([
      ...separately,
      {
        ...base.facts[0]!,
        id: "f-c21",
        key: rdpAdjustmentKey("c21"),
        category: "other",
        value: -1253,
      },
      communitySplit,
    ]);
    expect(run.value("schedule-rdp", "0.part1_section_a.7a_capital_gain_or_loss_col_d")).toBe(
      -1500,
    );
    expect(run.value("schedule-rdp", "0.part1_section_a.7a_capital_gain_or_loss_col_c")).toBe(1500);
    expect(run.value("schedule-rdp", "1.part1_section_c.21_student_loan_interest_col_d")).toBe(0);
    expect(run.value("form-540", "header.filing_status")).toBe("married_rdp_filing_separately");
  });
});

describe("Schedule RDP: the answers it waits for", () => {
  it("asks for the partner's return, and column D and Form 540 line 13 wait", () => {
    const run = evaluate(withoutFacts(RDP_PARTNER_RETURN_KEY));
    expect(run.pending.pendingFacts).toContain(RDP_PARTNER_RETURN_KEY);
    expect(run.value("schedule-rdp", "0.part1_section_a.1a_w2_box_1_wages_col_a")).toBe(95000);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    expect(run.value("form-540", "line.13_federal_agi")).toBeUndefined();
    expect(run.gap("form-540", "line.13_federal_agi")).toBeUndefined();
  });
  it("asks again for a partner's return whose limited capital loss has no line 16", () => {
    const facts = withoutFacts(RDP_PARTNER_RETURN_KEY).concat(
      partnerFact({ lines: { "1a": 38000, "7a": -3000 }, adjustedGrossIncome: 35000 }),
    );
    expect(evaluate(facts).pending.pendingFacts).toContain(RDP_PARTNER_RETURN_KEY);
  });
  it("asks for the partner's name and SSN", () => {
    const run = evaluate(withoutFacts(SPOUSE_KEYS.firstName, SPOUSE_KEYS.ssn));
    expect(run.pending.pendingFacts).toEqual(
      expect.arrayContaining([SPOUSE_KEYS.firstName, SPOUSE_KEYS.ssn]),
    );
  });
  it("asks for line 20 when a partner contributed to an IRA, and line 5 with a rental loss", () => {
    const run = evaluate(withoutFacts(rdpAdjustmentKey("c20"), rdpAdjustmentKey("b5")));
    expect(run.pending.pendingFacts).toEqual(
      expect.arrayContaining([rdpAdjustmentKey("c20"), rdpAdjustmentKey("b5")]),
    );
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
  // ftb-pub-737-2025::sec::line-1h::b02: the partner's coverage is imputed income in W-2 box 1.
  it("asks for line 1h, the health coverage exclusion, when a partner has W-2 wages", () => {
    const run = evaluate(withoutFacts(rdpAdjustmentKey("1h")));
    expect(run.pending.pendingFacts).toContain(rdpAdjustmentKey("1h"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    expect(run.value("form-540", "line.13_federal_agi")).toBeUndefined();
  });
  // A partner who contributed but deducted nothing as a single filer prints no line 20.
  it("asks for line 20 on a joint return when neither partner's return deducts an IRA", () => {
    const run = evaluate(
      withoutFacts(rdpAdjustmentKey("c20"), makeTraditionalIraFactKey("taxpayer")),
    );
    expect(run.pending.pendingFacts).toContain(rdpAdjustmentKey("c20"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
  it("asks for the partner's student loan interest with no line 21 on the partner's return", () => {
    const facts = withoutFacts(RDP_PARTNER_RETURN_KEY).concat(
      partnerFact({ studentLoanInterestPaid: undefined }),
    );
    const run = evaluate(facts);
    expect(run.pending.pendingFacts).toContain(RDP_PARTNER_RETURN_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
  it("shows a gap when the partner's lines do not add to the stated AGI", () => {
    const facts = withoutFacts(RDP_PARTNER_RETURN_KEY).concat(
      partnerFact({ adjustedGrossIncome: 70000 }),
    );
    expect(evaluate(facts).gap("form-540", "line.13_federal_agi")).toContain("partner's stated");
  });
});

describe("Form 540 and Schedule CA (540) on an RDP filing", () => {
  const run = evaluate();
  it("line 13 is Schedule RDP line 27, column D", () => {
    expect(run.value("schedule-rdp", LINE_27_D)).toBe(161676);
    expect(run.value("form-540", "line.13_federal_agi")).toBe(161676);
  });
  it("prints the California status, both partners and the box for a different status", () => {
    expect(run.value("form-540", "header.filing_status")).toBe("married_rdp_filing_jointly");
    expect(run.value("form-540", "header.ca_filing_status_differs_from_federal")).toBe(true);
    expect(run.value("form-540", "header.spouse_first_name")).toBe("Alliandre");
    expect(run.value("form-540", "header.spouse_last_name")).toBe("Tremaine");
    expect(run.value("form-540", "header.spouse_ssn")).toBe("400000732");
    expect(run.value("form-540", "line.7_personal_exemption_count")).toBe(2);
    expect(run.value("form-540", "line.9_senior_exemption_count")).toBe(1);
    expect(run.value("form-540", "line.32_exemption_credits")).toBe(459);
  });
  it("computes the lines that need the partner's California amounts", () => {
    expect(run.value("form-540", "line.12_state_wages")).toBe(128200);
    expect(run.value("form-540", "line.14_ca_adjustments_subtractions")).toBe(27500);
    expect(run.value("form-540", "line.31_tax_amount")).toBe(4589);
    expect(run.value("form-540", "line.71_ca_income_tax_withheld")).toBe(5450);
  });
  it("Schedule CA (540) column A is the worksheet's column D; column B is the couple's", () => {
    expect(run.value("schedule-ca", "0.line.1a_federal")).toBe(133000);
    expect(run.value("schedule-ca", "0.line.1h_federal")).toBe(-4800);
    expect(run.value("schedule-ca", "0.line.2a_federal")).toBe(800);
    expect(run.value("schedule-ca", "3.line.c27_federal")).toBe(161676);
    expect(run.value("schedule-ca", "0.line.b7_subtractions")).toBe(2000);
    expect(run.value("schedule-ca", "0.header.name")).toBe("Annoura Selwyn");
  });
  it("the partner's own dependents make line 10 a gap", () => {
    const facts = withoutFacts(RDP_PARTNER_RETURN_KEY).concat(
      partnerFact({ dependentsClaimed: 1 }),
    );
    const withChild = evaluate(facts);
    expect(withChild.gap("form-540", "line.10_dependent_exemption_count")).toContain("dependents");
    expect(withChild.gap("form-540", "line.32_exemption_credits")).toContain("dependents");
    expect(withChild.value("form-540", "line.7_personal_exemption_count")).toBe(2);
  });
  // ca-3532-inst-2025::sec::general-information::b02: "if you claim HOH filing status".
  it("FTB 3532 does not file for a federal head of household filing jointly for California", () => {
    const headOfHousehold = withDecisions({ "decisions.scope.filing_status": "head_of_household" });
    expect(evaluate(base.facts, headOfHousehold).files("form-3532")).toBe(false);
    const federalOnly = evaluate(withoutFacts(CA_FILING_STATUS_KEY), headOfHousehold);
    expect(federalOnly.files("form-3532")).toBe(true);
  });
  it("with Schedule RDP decided not to file, line 13 is a gap", () => {
    const run = evaluate(
      base.facts,
      withDecisions({ "decisions.scope.must_file_schedule_rdp": false }),
    );
    expect(run.files("schedule-rdp")).toBe(false);
    expect(run.gap("form-540", "line.13_federal_agi")).toContain("combines both partners");
  });
  it("Form 540 2EZ and Form 540NR are gaps on every line", () => {
    const twoEz = evaluate(
      base.facts,
      withDecisions({ "decisions.scope.must_file_540_2ez": true }),
    );
    expect(twoEz.gap("form-540-2ez", "0.header.filing_status")).toContain("Form 540 2EZ");
    const partYear = evaluate(
      base.facts,
      withDecisions({
        "decisions.scope.ca_residency": "part_year",
        "decisions.scope.must_file_540nr": true,
      }),
    );
    expect(partYear.gap("form-540nr", "1.line.13_federal_agi")).toContain("Form 540NR");
  });
});

describe("no RDP answers: nothing changes", () => {
  it("a single Californian's Form 540 takes Form 1040 line 11b and leaves the box unchecked", () => {
    const run = evaluateScenario({
      filing: { id: "masema", taxYear: masemaScenario.taxYear },
      facts: masemaScenario.facts,
      decisions: masemaScenario.decisions,
      authEmail: null,
    });
    const field = (id: string) =>
      run.forms.get("form-540")?.fields.find((each) => each.fieldId === `form-540.${id}`)?.result;
    const federal = run.forms
      .get("form-1040")
      ?.fields.find((each) => each.fieldId === "form-1040.line.11b")?.result;
    expect(run.forms.get("schedule-rdp")?.mustFile).toMatchObject({ ok: true, value: false });
    expect(field("line.13_federal_agi")).toMatchObject({
      ok: true,
      value: federal?.ok ? federal.value : NaN,
    });
    expect(field("header.ca_filing_status_differs_from_federal")).toMatchObject({
      ok: true,
      value: false,
    });
  });
});

describe("Schedule RDP: fields", () => {
  it("every catalog field has a rule", () => {
    registerAllForms();
    const missing = catalog.fields
      .map((field) => field.fieldId)
      .filter((fieldId) => bindingKind(fieldId) !== "binding");
    expect(missing).toEqual([]);
  });
});
