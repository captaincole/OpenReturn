/*
 * Form 8992 on a whole return: who files it, the answers it waits for, its
 * gaps, and where line 5 goes (Schedule 1 line 8o, Form 1040 line 8, Schedule
 * CA (540) line 8o). The synthetic conail and branlet scenarios are the base.
 */

import { describe, expect, it } from "vitest";
import {
  isCfcTestedItemFactKey,
  makeCfcTestedItemFactKey,
  type CfcTestedItemValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { branletScenario } from "../../../scenarios/synthetic/branlet/index.js";
import { conailScenario as base } from "../../../scenarios/synthetic/conail/index.js";

const FORM = "form-8992";
const MUST_FILE = "decisions.scope.must_file_8992";
const SCHEDULE_A_MUST_FILE = "decisions.scope.must_file_8992_schedule_a";
const LINE_5 = `${FORM}.0.part2.5_gilti`;
const LINE_8O = "schedule-1.0.line.8o";

const isCfc = (fact: TaxFactRow) => isCfcTestedItemFactKey(fact.key);
const ownFacts = base.facts.filter((fact) => !isCfc(fact));
const template = base.facts.find(isCfc)!;

const cfcFact = (slug: string, value: Partial<CfcTestedItemValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeCfcTestedItemFactKey(slug),
  value: { ...(template.value as CfcTestedItemValue), ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow => ({
  ...base.decisions[0],
  id: `d-${key}`,
  decisionKey: key,
  decision: value,
});

function evaluate(
  facts: TaxFactRow[] = base.facts,
  decisions: AIDecisionRow[] = base.decisions,
  scenario = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-8992-test", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok === true && mustFile.value === true;
  };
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
  return { result, files, field, value, missing: result.filingInfo.missingInputs?.[FORM] ?? [] };
}

describe("who files (irs-8992-inst-2025::sec::general-instructions::b01, ::who-must-file::b01)", () => {
  it("conail: the stated CFCs file it, with no decision", () => {
    const run = evaluate();
    expect(run.files(FORM)).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.value(LINE_5)).toBe(606500);
  });

  it("no CFC and no decision: it does not file, and line 8o is blank", () => {
    const run = evaluate(ownFacts);
    expect(run.files(FORM)).toBe(false);
    expect(run.files("schedule-1")).toBe(false);
  });

  it("its decision of false keeps it off, with Schedule A and line 8o", () => {
    const run = evaluate(base.facts, [...base.decisions, decision(MUST_FILE, false)]);
    expect(run.files(FORM)).toBe(false);
    expect(run.files("form-8992-schedule-a")).toBe(false);
    expect(run.value(LINE_8O)).toBeUndefined();
  });

  it("its decision with no CFC: it files; Part I line 3 is 0 and Part II is blank", () => {
    const run = evaluate(ownFacts, [...base.decisions, decision(MUST_FILE, true)]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value(`${FORM}.0.part1.3_net_cfc_tested_income`)).toBe(0);
    expect(run.value(LINE_5)).toBeUndefined();
    expect(run.files("schedule-1")).toBe(false);
  });

  it("Schedule A's own decision files it too (when-and-where-to-file::b01)", () => {
    const run = evaluate(ownFacts, [...base.decisions, decision(SCHEDULE_A_MUST_FILE, true)]);
    expect(run.files(FORM)).toBe(true);
  });
});

describe("answers and gaps", () => {
  it("a CFC that waits for an answer: Form 8992 lists it, and Schedule 1 lines 8o to 10 wait", () => {
    const broken = cfcFact("broken", { proRataShare: undefined });
    const run = evaluate([...base.facts, broken]);
    expect(run.missing).toEqual([broken.key]);
    expect(pendingInputs(run.result).pendingFacts).toContain(broken.key);
    expect(run.value(LINE_5)).toBeUndefined();
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value(LINE_8O)).toBeUndefined();
    expect(run.value("schedule-1.0.line.10")).toBeUndefined();
  });

  it("both spouses own CFCs: every line and Schedule 1 lines 8o to 10 are unsupported", () => {
    const run = evaluate([...base.facts, cfcFact("conail-own", { owner: "taxpayer" })]);
    expect(run.field(LINE_5)).toMatchObject({ unsupported: true });
    expect(run.field(LINE_8O)).toMatchObject({ unsupported: true });
    expect(run.field("schedule-1.0.line.9")).toMatchObject({ unsupported: true });
  });

  it("Schedule A decided off: Form 8992 cannot be figured (a consolidated group uses Schedule B)", () => {
    const run = evaluate(base.facts, [...base.decisions, decision(SCHEDULE_A_MUST_FILE, false)]);
    expect(run.files(FORM)).toBe(true);
    expect(run.field(LINE_5)).toMatchObject({ unsupported: true });
  });
});

describe("the header (item-a-identifying-number::b01, item-b-identifying-number::b01)", () => {
  it("conail: the spouse is the U.S. shareholder, with her SSN in item B", () => {
    const run = evaluate();
    expect(run.value(`${FORM}.0.header.filer_name`)).toBe("Conail Dunmoor & Ilyena Dunmoor");
    expect(run.value(`${FORM}.0.header.a_filer_identifying_number`)).toBe("400008996");
    expect(run.value(`${FORM}.0.header.us_shareholder_name`)).toBe("Ilyena Dunmoor");
    expect(run.value(`${FORM}.0.header.b_us_shareholder_identifying_number`)).toBe("400008997");
  });

  it("branlet: a single filer is the shareholder, so item B is blank", () => {
    const run = evaluate(branletScenario.facts, branletScenario.decisions, branletScenario);
    expect(run.value(`${FORM}.0.header.us_shareholder_name`)).toBe("Branlet Ashcombe");
    expect(run.value(`${FORM}.0.header.b_us_shareholder_identifying_number`)).toBeUndefined();
  });
});

describe("line 5 reaches the return once (irs-1040-inst-2025::sec::line-8o::b01)", () => {
  it("Schedule 1 line 8o and Form 1040 line 8 add line 5 once to the wages", () => {
    const run = evaluate();
    expect(run.value(LINE_8O)).toBe(606500);
    expect(run.value("form-1040.line.9")).toBe(190000 + 606500);
  });

  it("line 5 of 0: line 8o is blank and Schedule 1 does not file", () => {
    const facts = [...ownFacts, cfcFact("small", { proRataShareOfQbai: 10000000 })];
    const run = evaluate(facts);
    expect(run.value(LINE_5)).toBe(0);
    expect(run.value(LINE_8O)).toBeUndefined();
    expect(run.files("schedule-1")).toBe(false);
  });

  it("California subtracts it: Schedule CA (540) line 8o, columns A and B (line-8-other-income::b03)", () => {
    const run = evaluate(branletScenario.facts, branletScenario.decisions, branletScenario);
    expect(run.value("schedule-ca.1.line.b8o_federal")).toBe(116000);
    expect(run.value("schedule-ca.1.line.b8o_subtractions")).toBe(116000);
    expect(run.value("form-540.line.17_ca_agi")).toBe(120000);
  });

  it("a nonresident subtracts it too: Schedule CA (540NR) line 8o, columns A and B (ca-540nr-sched-ca-inst-2025::sec::line-8-other-income::b03)", () => {
    const residentKeys = ["decisions.scope.ca_residency", "decisions.scope.must_file_ca_540"];
    const decisions = [
      ...branletScenario.decisions.filter((each) => !residentKeys.includes(each.decisionKey)),
      decision("decisions.scope.ca_residency", "non_resident"),
      decision("decisions.scope.must_file_540nr", true),
      decision("decisions.scope.must_file_ca_540", false),
    ];
    const run = evaluate(branletScenario.facts, decisions, branletScenario);
    expect(run.files("schedule-ca-540nr")).toBe(true);
    expect(run.files("schedule-ca")).toBe(false);
    expect(run.value("schedule-ca-540nr.1.line.b8o_federal")).toBe(116000);
    expect(run.value("schedule-ca-540nr.1.line.b8o_subtractions")).toBe(116000);
    expect(run.value("schedule-ca-540nr.2.line.b10_total_ca_law")).toBe(120000);
  });
});
