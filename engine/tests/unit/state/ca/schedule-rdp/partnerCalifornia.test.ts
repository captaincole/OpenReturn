/*
 * The other partner's California amounts on a joint RDP return
 * (facts/kinds/caRdpPartnerCalifornia.ts, schedule-rdp/partnerCalifornia.ts):
 * the Form 540 and Schedule CA (540) lines that compute with them, wait
 * without them and keep a named gap on a separate return or beside another
 * California form. The synthetic scenarios annoura and reanne are the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  RDP_PARTNER_CALIFORNIA_KEY,
  readRdpPartnerCalifornia,
  type RdpPartnerCaliforniaValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import {
  RDP_SEPARATE_RETURN,
  rdpOtherFormsGap,
} from "../../../../../src/state/ca/schedule-rdp/partnerCalifornia.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { annouraScenario as annoura } from "../../../../scenarios/synthetic/annoura/index.js";
import { jisaoScenario } from "../../../../scenarios/synthetic/jisao/index.js";
import { reanneScenario as reanne } from "../../../../scenarios/synthetic/reanne/index.js";
import { tcbCa001Scenario } from "../../../../scenarios/tcb-ca-001/index.js";
import { tcbCa007Scenario } from "../../../../scenarios/tcb-ca-007/index.js";
import type { Scenario } from "../../../../types.js";

function evaluate(scenario: Scenario, facts = scenario.facts, decisions = scenario.decisions) {
  const result = evaluateScenario({
    filing: { id: `rdp-partner-${scenario.name}`, taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (fieldId: string) => {
    const formId = fieldId.slice(0, fieldId.indexOf("."));
    return result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
  };
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const gap = (fieldId: string) => {
    const found = field(fieldId);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  return { result, value, gap, pending: pendingInputs(result) };
}

const partnerRow = (scenario: Scenario) =>
  scenario.facts.find((fact) => fact.key === RDP_PARTNER_CALIFORNIA_KEY)!;

const withPartner = (scenario: Scenario, change: Partial<RdpPartnerCaliforniaValue>) => {
  const row = partnerRow(scenario);
  const value = { ...(row.value as RdpPartnerCaliforniaValue), ...change };
  return scenario.facts.map((fact) => (fact === row ? { ...row, value } : fact));
};

const without = (scenario: Scenario, key: string): TaxFactRow[] =>
  scenario.facts.filter((fact) => fact.key !== key);

const withDecision = (scenario: Scenario, key: string, decision: unknown): AIDecisionRow[] => [
  ...scenario.decisions.filter((row) => row.decisionKey !== key),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision,
    rationale: "test",
  }),
];

/* Each newly computed line of annoura, with its value from the partner's stated amounts. */
const ANNOURA_LINES: Record<string, number> = {
  "form-540.line.12_state_wages": 128200,
  "form-540.line.14_ca_adjustments_subtractions": 27500,
  "form-540.line.17_ca_agi": 134176,
  "form-540.line.18_deductions": 11412,
  "form-540.line.19_taxable_income": 122764,
  "form-540.line.31_tax_amount": 4589,
  "form-540.line.33_tax_after_exemption_credits": 4130,
  "form-540.line.64_total_tax": 4130,
  "form-540.line.71_ca_income_tax_withheld": 5450,
  "form-540.line.72_ca_estimated_tax_payments": 600,
  "form-540.line.78_total_payments": 6050,
  "form-540.line.115_refund_or_no_amount_due": 1920,
  "schedule-ca.0.line.6b_subtractions": 25500,
  "schedule-ca.0.line.b7_subtractions": 2000,
  "schedule-ca.3.line.c27_subtractions": 27500,
  "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 11412,
};

/* Reanne's lines that add the partner's part or combine both Schedules A. */
const REANNE_LINES: Record<string, number> = {
  "form-540.line.12_state_wages": 193000,
  "form-540.line.16_ca_adjustments_additions": 4500,
  "form-540.line.18_deductions": 19600,
  "form-540.line.71_ca_income_tax_withheld": 6100,
  "form-540.line.72_ca_estimated_tax_payments": 1000,
  "form-540.line.111_amount_you_owe": 1942,
  "schedule-ca.0.line.1a_additions": 3000,
  "schedule-ca.0.line.2b_subtractions": 800,
  "schedule-ca.0.line.2b_additions": 1500,
  "schedule-ca.4.page2.taxes_5a_federal": 8380,
  "schedule-ca.4.page2.interest_8a_federal": 12000,
  "schedule-ca.4.page2.medical_agi_line11b": 193000,
  "schedule-ca.5.page2.total_itemized_17_federal": 27980,
  "schedule-ca.5.page2.job_expenses_23_agi": 193000,
  "schedule-ca.5.page2.total_itemized_29": 19600,
};

describe.each([
  { scenario: annoura, lines: ANNOURA_LINES },
  { scenario: reanne, lines: REANNE_LINES },
])("$scenario.name: the partner's California amounts", ({ scenario, lines }) => {
  it("computes each line with the fact", () => {
    const run = evaluate(scenario);
    const values = Object.fromEntries(Object.keys(lines).map((id) => [id, run.value(id)]));
    expect(values).toEqual(lines);
    expect(run.pending.pendingFacts).not.toContain(RDP_PARTNER_CALIFORNIA_KEY);
  });

  it("without the fact, each line waits with no gap and the key is asked", () => {
    const run = evaluate(scenario, without(scenario, RDP_PARTNER_CALIFORNIA_KEY));
    expect(run.pending.pendingFacts).toContain(RDP_PARTNER_CALIFORNIA_KEY);
    for (const id of Object.keys(lines)) {
      expect(run.value(id), id).toBeUndefined();
      expect(run.gap(id), id).toBeUndefined();
    }
    // Line 13 and the exemptions do not need it.
    expect(run.value("form-540.line.13_federal_agi")).toBeTypeOf("number");
  });

  it("asks again for a fact with a part that is not an amount", () => {
    const facts = withPartner(scenario, { stateWages: "75,000" as unknown as number });
    const run = evaluate(scenario, facts);
    expect(run.pending.pendingFacts).toContain(RDP_PARTNER_CALIFORNIA_KEY);
    expect(run.value("form-540.line.12_state_wages")).toBeUndefined();
  });
});

describe("the partner fact", () => {
  const row = (value: unknown): TaxFactRow[] => [{ ...partnerRow(reanne), value } as TaxFactRow];
  const valid = partnerRow(reanne).value as RdpPartnerCaliforniaValue;

  it("refuses a Schedule CA line the engine figures for the couple from column A", () => {
    const scheduleCa = { subtractions: { "6b": 24200 }, additions: {} };
    expect(readRdpPartnerCalifornia(row({ ...valid, scheduleCa }))).toBeUndefined();
  });

  it("takes 'none' for a partner with nothing Schedule A lists", () => {
    const none = { ...valid, itemizedDeductions: "none" };
    expect(readRdpPartnerCalifornia(row(none))?.itemizedDeductions).toBe("none");
  });

  it("asks again when both partners have mortgage interest and the debt answer is missing", () => {
    const itemized = valid.itemizedDeductions as Exclude<
      RdpPartnerCaliforniaValue["itemizedDeductions"],
      "none"
    >;
    const facts = withPartner(reanne, {
      itemizedDeductions: { scheduleA: itemized.scheduleA },
    });
    const run = evaluate(reanne, facts);
    expect(run.pending.pendingFacts).toContain(RDP_PARTNER_CALIFORNIA_KEY);
    expect(run.value("form-540.line.18_deductions")).toBeUndefined();
  });
});

describe("Part II limits the engine does not figure for the couple", () => {
  const itemized = (
    reanne.facts.find((fact) => fact.key === RDP_PARTNER_CALIFORNIA_KEY)!
      .value as RdpPartnerCaliforniaValue
  ).itemizedDeductions as Exclude<RdpPartnerCaliforniaValue["itemizedDeductions"], "none">;

  it("combined home debt over $750,000 is a gap on line 8", () => {
    const run = evaluate(
      reanne,
      withPartner(reanne, {
        itemizedDeductions: { ...itemized, combinedHomeDebtWithinLimit: false },
      }),
    );
    expect(run.gap("schedule-ca.4.page2.interest_8a_federal")).toContain("$750,000");
    expect(run.gap("schedule-ca.5.page2.total_itemized_17_federal")).toContain("$750,000");
  });

  it("the partner's investment interest is a gap on line 9", () => {
    const run = evaluate(
      reanne,
      withPartner(reanne, {
        itemizedDeductions: { ...itemized, scheduleA: { ...itemized.scheduleA, "9": 500 } },
      }),
    );
    expect(run.gap("schedule-ca.4.page2.interest_9_federal")).toContain("Form 4952");
    expect(run.gap("schedule-ca.4.page2.interest_10_federal")).toContain("Form 4952");
  });

  it("the partner's medical expenses join line 1 and the floor is on the couple's AGI", () => {
    const run = evaluate(
      reanne,
      withPartner(reanne, {
        itemizedDeductions: { ...itemized, scheduleA: { ...itemized.scheduleA, "1": 20000 } },
      }),
    );
    expect(run.value("schedule-ca.4.page2.medical_dental_expenses")).toBe(20000);
    // 20,000 less 7.5% of 193,000 (14,475).
    expect(run.value("schedule-ca.4.page2.medical_line4_federal")).toBe(5525);
  });
});

describe("the gaps that stay", () => {
  it("a separate California return keeps its named gap", () => {
    const separately = annoura.facts.map((fact) =>
      fact.key === CA_FILING_STATUS_KEY ? { ...fact, value: "married_filing_separately" } : fact,
    );
    const run = evaluate(annoura, separately);
    for (const id of [
      "form-540.line.12_state_wages",
      "form-540.line.31_tax_amount",
      "schedule-ca.0.line.b7_subtractions",
    ]) {
      expect(run.gap(id), id).toBe(RDP_SEPARATE_RETURN);
    }
    expect(run.pending.pendingFacts).not.toContain(RDP_PARTNER_CALIFORNIA_KEY);
  });

  it("Schedule P names itself from line 40 on; Schedule CA and lines 12 to 35 still compute", () => {
    const run = evaluate(
      reanne,
      reanne.facts,
      withDecision(reanne, "decisions.scope.must_file_schedule_p", true),
    );
    expect(run.gap("form-540.line.64_total_tax")).toBe(rdpOtherFormsGap(["schedule-p"]));
    expect(run.gap("form-540.line.111_amount_you_owe")).toBe(rdpOtherFormsGap(["schedule-p"]));
    expect(run.value("form-540.line.35_total_tax_after_credits")).toBe(9042);
    expect(run.value("schedule-ca.5.page2.total_itemized_29")).toBe(19600);
  });

  it("another California form that files names itself on every line", () => {
    const run = evaluate(
      reanne,
      reanne.facts,
      withDecision(reanne, "decisions.scope.must_file_3514", true),
    );
    expect(run.gap("form-540.line.12_state_wages")).toBe(rdpOtherFormsGap(["form-3514"]));
    expect(run.gap("schedule-ca.0.line.2b_subtractions")).toBe(rdpOtherFormsGap(["form-3514"]));
  });
});

describe("the deductions comparison", () => {
  it("shows the couple's California side with the partner's amounts", () => {
    const ca = evaluate(reanne).result.deductions.comparison?.ca;
    expect(ca).toMatchObject({ itemized: 19600, standard: 11412, recommendation: "itemize" });
  });

  it("has no California side while the partner's amounts are not stated", () => {
    const run = evaluate(reanne, without(reanne, RDP_PARTNER_CALIFORNIA_KEY));
    expect(run.result.deductions.comparison?.ca).toBeUndefined();
    expect(run.result.deductions.comparison?.federal).toBeDefined();
  });
});

/* Form 540 and Schedule CA (540) on returns that are not RDP filings: each locked value as before. */
describe.each([tcbCa001Scenario, tcbCa007Scenario, jisaoScenario])(
  "$name, not an RDP filing",
  (scenario) => {
    it("computes every locked Form 540 and Schedule CA value as before", () => {
      const run = evaluate(scenario);
      const locked = scenario.forms
        .filter((form) => form.formId === "form-540" || form.formId === "schedule-ca")
        .flatMap((form) => Object.entries(form.expected.engineFields));
      expect(locked.length).toBeGreaterThan(10);
      const values = Object.fromEntries(locked.map(([id]) => [id, run.value(id) ?? run.gap(id)]));
      expect(values).toEqual(Object.fromEntries(locked));
      expect(run.pending.pendingFacts).not.toContain(RDP_PARTNER_CALIFORNIA_KEY);
    });
  },
);
