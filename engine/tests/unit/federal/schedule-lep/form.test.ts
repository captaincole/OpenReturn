/*
 * Schedule LEP on a whole return: who files, one copy for each spouse who
 * asks, the header of each copy, the waits, and "no facts, nothing changes".
 * The synthetic samitsu scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeLanguagePreferenceFactKey,
  type LanguagePreferenceChoice,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { scheduleLepBindings } from "../../../../src/federal/schedule-lep/bindings.js";
import type { ScheduleLepFilingInfo } from "../../../../src/federal/schedule-lep/filingInfo.js";
import { LINE_1_BOXES } from "../../../../src/federal/schedule-lep/lines.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { samitsuDecisions } from "../../../scenarios/synthetic/samitsu/decisions.js";
import {
  SAMITSU_TAX_YEAR,
  SAMITSU_USER_ID,
  samitsuFacts,
} from "../../../scenarios/synthetic/samitsu/facts.js";

const TAXPAYER_KEY = makeLanguagePreferenceFactKey("taxpayer");
const SPOUSE_KEY = makeLanguagePreferenceFactKey("spouse");
const MUST_FILE_KEY = "decisions.scope.must_file_schedule_lep";
const withoutRequests = samitsuFacts.filter(
  (fact) => fact.key !== TAXPAYER_KEY && fact.key !== SPOUSE_KEY,
);

const request = (key: string, choice: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: SAMITSU_USER_ID,
  taxYear: SAMITSU_TAX_YEAR,
  category: "identity",
  key,
  value: { choice },
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const replaced = (key: string, value: unknown): AIDecisionRow[] => [
  ...samitsuDecisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: SAMITSU_USER_ID,
    taxYear: SAMITSU_TAX_YEAR,
    key,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = samitsuDecisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-lep-test", taxYear: SAMITSU_TAX_YEAR },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-lep");
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const info = result.filingInfo as ScheduleLepFilingInfo;
  const pending = pendingInputs(result);
  return { result, files, info, pending };
}

/* One copy's fields, read through the bindings with its copy index. */
function copyOf(info: ScheduleLepFilingInfo, index: number) {
  const bindings = scheduleLepBindings();
  const copy = { ...info, scheduleLepCopyIndex: index };
  const checked = LINE_1_BOXES.filter((box) => bindings[box.field]!({} as never, copy) === true);
  return {
    name: bindings["0.header.requester_name"]!({} as never, copy),
    ssn: bindings["0.header.requester_ssn"]!({} as never, copy),
    checked: checked.map((box) => box.choice),
  };
}

const sameChoice = (choice: LanguagePreferenceChoice) => [
  ...withoutRequests,
  request(TAXPAYER_KEY, choice),
  request(SPOUSE_KEY, choice),
];

describe("Schedule LEP on the samitsu return", () => {
  const run = evaluate(samitsuFacts);

  it("files, with one copy for each spouse who asks, the taxpayer first", () => {
    expect(run.files).toBe(true);
    expect(run.info.scheduleLepRequests?.map((each) => each.owner)).toEqual(["taxpayer", "spouse"]);
  });

  it("copy 1 is Samitsu's: her name, her SSN, 012 Japanese", () => {
    expect(copyOf(run.info, 0)).toEqual({
      name: "Samitsu Okadera",
      ssn: run.info.taxpayerSSN,
      checked: ["japanese"],
    });
  });

  it("copy 2 is Benedita's: 'enter the SSN only of the spouse making the request'", () => {
    expect(copyOf(run.info, 1)).toEqual({
      name: "Benedita Okadera",
      ssn: run.info.spouseSSN,
      checked: ["portuguese"],
    });
    expect(run.info.spouseSSN).not.toEqual(run.info.taxpayerSSN);
  });

  it("asks for nothing more", () => {
    expect(run.info.missingInputs?.["schedule-lep"]).toEqual([]);
  });
});

describe("who files", () => {
  it("both spouses with the same language file a separate form each (joint-return::b01)", () => {
    const run = evaluate(sameChoice("spanish"));
    expect(run.info.scheduleLepRequests).toHaveLength(2);
    expect(copyOf(run.info, 0).checked).toEqual(["spanish"]);
    expect(copyOf(run.info, 1).checked).toEqual(["spanish"]);
  });

  it("only the spouse asks on a joint return: one copy, the spouse's name and SSN", () => {
    const run = evaluate([...withoutRequests, request(SPOUSE_KEY, "tagalog")]);
    expect(run.files).toBe(true);
    expect(copyOf(run.info, 0)).toEqual({
      name: "Benedita Okadera",
      ssn: run.info.spouseSSN,
      checked: ["tagalog"],
    });
  });

  it("box 000 cancels a previous election and checks nothing else", () => {
    const run = evaluate([...withoutRequests, request(TAXPAYER_KEY, "cancel_previous_election")]);
    expect(run.files).toBe(true);
    expect(copyOf(run.info, 0).checked).toEqual(["cancel_previous_election"]);
  });

  it("a spouse's request is not on a separate return", () => {
    const decisions = replaced("decisions.scope.filing_status", "married_filing_separately");
    const both = evaluate(samitsuFacts, decisions);
    expect(both.info.scheduleLepRequests?.map((each) => each.owner)).toEqual(["taxpayer"]);
    const spouseOnly = evaluate([...withoutRequests, request(SPOUSE_KEY, "arabic")], decisions);
    expect(spouseOnly.files).toBe(false);
  });

  it("no request files no Schedule LEP and asks nothing: the form is not mandatory", () => {
    const run = evaluate(withoutRequests);
    expect(run.files).toBe(false);
    expect(run.info.scheduleLepRequests).toBeUndefined();
    expect(run.pending.pendingFacts).not.toContain(TAXPAYER_KEY);
  });

  it("the decision wins over a request", () => {
    const run = evaluate(samitsuFacts, replaced(MUST_FILE_KEY, false));
    expect(run.files).toBe(false);
    expect(run.info.scheduleLepRequests).toBeUndefined();
  });
});

describe("the waits", () => {
  it("a decision to file with no request asks for the taxpayer's choice; every field is blank", () => {
    const run = evaluate(withoutRequests, replaced(MUST_FILE_KEY, true));
    expect(run.files).toBe(true);
    expect(run.info.missingInputs?.["schedule-lep"]).toEqual([TAXPAYER_KEY]);
    expect(run.pending.pendingFacts).toContain(TAXPAYER_KEY);
    expect(copyOf(run.info, 0)).toEqual({ name: undefined, ssn: undefined, checked: [] });
  });

  it("a choice that is not on the form's list files the form and is asked again", () => {
    const run = evaluate([...withoutRequests, request(TAXPAYER_KEY, "german")]);
    expect(run.files).toBe(true);
    expect(run.info.missingInputs?.["schedule-lep"]).toEqual([TAXPAYER_KEY]);
    expect(run.info.scheduleLepRequests).toEqual([]);
  });

  it("the spouse's bad choice is asked on a joint return and ignored on a separate one", () => {
    const facts = [...withoutRequests, request(SPOUSE_KEY, "german")];
    expect(evaluate(facts).info.missingInputs?.["schedule-lep"]).toEqual([SPOUSE_KEY]);
    const separate = evaluate(
      facts,
      replaced("decisions.scope.filing_status", "married_filing_separately"),
    );
    expect(separate.files).toBe(false);
  });
});

describe("No Schedule LEP facts: nothing changes", () => {
  it("every field of every other form is the same with and without the requests", () => {
    const valuesOf = (facts: TaxFactRow[]) => {
      const out = new Map<string, string>();
      for (const [formId, form] of evaluate(facts).result.forms) {
        if (formId === "schedule-lep") continue;
        out.set(`${formId}.mustFile`, JSON.stringify(form.mustFile));
        for (const field of form.fields) out.set(field.fieldId, JSON.stringify(field.result));
      }
      return out;
    };
    expect(valuesOf(samitsuFacts)).toEqual(valuesOf(withoutRequests));
  });

  it("the return's tax is the same: Form 1040 line 24 is $4,122", () => {
    const form1040 = evaluate(withoutRequests).result.forms.get("form-1040");
    const line24 = form1040?.fields.find((field) => field.fieldId === "form-1040.line.24")?.result;
    expect(line24).toEqual(expect.objectContaining({ ok: true, value: 4122 }));
  });
});
