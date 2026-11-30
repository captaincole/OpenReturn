/*
 * A section 962 election (federal/section962.ts): an individual files Form 1118
 * or Form 8993 only with it. The engine does not compute its tax, so Form 1040
 * line 16 and Schedule 1 lines 8n and 8o are named gaps with it
 * (irs-1040-inst-2025::sec::line-16::b01, ::line-8o::b01).
 */

import { describe, expect, it } from "vitest";
import type { AIDecisionRow } from "../../../src/facts/rows.js";
import {
  hasSection962Election,
  section962InclusionReason,
  SECTION_962_TAX_REASON,
} from "../../../src/federal/section962.js";
import { evaluateScenario } from "../../../src/index.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { aeldraScenario } from "../../scenarios/synthetic/aeldra/index.js";
import { branletScenario } from "../../scenarios/synthetic/branlet/index.js";
import { moridinScenario } from "../../scenarios/synthetic/moridin/index.js";
import { tamraScenario } from "../../scenarios/synthetic/tamra/index.js";
import type { Scenario } from "../../types.js";

const FORM_1118 = "decisions.scope.must_file_1118";
const FORM_8993 = "decisions.scope.must_file_8993";

const resolution = (value: boolean) => ({ decisionKey: "test", value, derivation: undefined });

const decision = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const without = (scenario: Scenario, key: string) =>
  scenario.decisions.filter((each) => each.decisionKey !== key);

function evaluate(scenario: Scenario, decisions: AIDecisionRow[] = scenario.decisions) {
  const result = evaluateScenario({
    filing: { id: "section-962-test", taxYear: scenario.taxYear },
    facts: scenario.facts,
    decisions,
    authEmail: null,
  });
  const field = (fieldId: string) => {
    for (const form of result.forms.values()) {
      const found = form.fields.find((each) => each.fieldId === fieldId);
      if (found) return found.result;
    }
    return undefined;
  };
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const reason = (fieldId: string) => {
    const found = field(fieldId) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported === true ? found.reason : undefined;
  };
  return { value, reason };
}

describe("hasSection962Election", () => {
  it("is true when Form 1118 files (irs-1118-inst-2025::sec::who-must-file::b02)", () => {
    expect(hasSection962Election({ mustFile: { "form-1118": resolution(true) } })).toBe(true);
  });

  it("is true when Form 8993 files (irs-8993-inst-2025::sec::who-must-file::b01)", () => {
    expect(hasSection962Election({ mustFile: { "form-8993": resolution(true) } })).toBe(true);
  });

  it("is false when neither files", () => {
    expect(hasSection962Election({})).toBe(false);
    const neither = { "form-1118": resolution(false), "form-8993": resolution(false) };
    expect(hasSection962Election({ mustFile: neither })).toBe(false);
  });
});

describe("Form 1040 line 16 (irs-1040-inst-2025::sec::line-16::b01)", () => {
  it("tamra, Form 8993 files: line 16 is the section 962 gap, and lines 18 to 35a are blank", () => {
    const run = evaluate(tamraScenario);
    expect(run.reason("form-1040.line.16")).toBe(SECTION_962_TAX_REASON);
    expect(run.value("form-1040.line.15")).toBe(169250);
    expect(run.value("form-1040.line.24")).toBeUndefined();
    expect(run.value("form-1040.line.35a")).toBeUndefined();
  });

  it("moridin, Form 1118 files: line 16 is the gap, and box 3 names it too", () => {
    const run = evaluate(moridinScenario);
    expect(run.reason("form-1040.line.16")).toBe(SECTION_962_TAX_REASON);
    expect(run.reason("form-1040.line.16_from_other_form")).toBe(SECTION_962_TAX_REASON);
  });

  it("without the election the part is 0: line 16 is the tax on taxable income", () => {
    expect(
      evaluate(tamraScenario, without(tamraScenario, FORM_8993)).value("form-1040.line.16"),
    ).toBe(33467);
    expect(
      evaluate(moridinScenario, without(moridinScenario, FORM_1118)).value("form-1040.line.16"),
    ).toBe(33467);
  });
});

describe("Schedule 1 lines 8n and 8o with the election (irs-1040-inst-2025::sec::line-8o::b01)", () => {
  const resident = (scenario: Scenario) => [
    ...scenario.decisions.filter(
      (each) =>
        each.decisionKey !== "decisions.scope.must_file_ca_540" &&
        each.decisionKey !== "decisions.scope.ca_residency",
    ),
    decision(scenario, "decisions.scope.must_file_ca_540", true),
    decision(scenario, "decisions.scope.ca_residency", "full_year"),
  ];

  it("line 8n, Form 5471's section 951(a) inclusion, is a gap; Schedule CA line 8n is blank", () => {
    const decisions = [...resident(aeldraScenario), decision(aeldraScenario, FORM_1118, true)];
    const run = evaluate(aeldraScenario, decisions);
    expect(run.reason("schedule-1.0.line.8n")).toBe(
      section962InclusionReason("8n", "section 951(a)"),
    );
    expect(run.value("schedule-ca.1.line.b8n_federal")).toBeUndefined();
    expect(run.value("schedule-ca.1.line.b8n_subtractions")).toBeUndefined();
  });

  it("line 8o, Form 8992's GILTI inclusion, is a gap; Schedule CA line 8o is blank", () => {
    const decisions = [...branletScenario.decisions, decision(branletScenario, FORM_8993, true)];
    const run = evaluate(branletScenario, decisions);
    expect(run.reason("schedule-1.0.line.8o")).toBe(
      section962InclusionReason("8o", "section 951A (GILTI)"),
    );
    expect(run.value("schedule-ca.1.line.b8o_federal")).toBeUndefined();
    expect(run.value("schedule-ca.1.line.b8o_subtractions")).toBeUndefined();
  });

  it("without the election both lines keep their amounts", () => {
    expect(evaluate(aeldraScenario).value("schedule-1.0.line.8n")).toBeGreaterThan(0);
    expect(evaluate(branletScenario).value("schedule-1.0.line.8o")).toBe(116000);
  });
});
