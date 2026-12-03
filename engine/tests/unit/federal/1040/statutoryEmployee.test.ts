/*
 * Law audit 1040-F23, schedule-c-F1, 8995-a-F4: a Form W-2 with box 13
 * "Statutory employee" checked. "Statutory employees report the amount shown
 * in box 1 of Form W-2 on a Schedule C along with any related business
 * expenses" (irs-1040-inst-2025::sec::were-you-a-statutory::b01). "Enter your
 * statutory employee income from box 1 of Form W-2 on line 1 of Schedule C and
 * check the box on that line ... you do not owe self-employment tax on these
 * earnings ... If you had both self-employment income and statutory employee
 * income, you must file two Schedules C" (irs-1040sc-inst-2025::sec::line-1::b01).
 * Its net profit is QBI (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b04).
 *
 * The finding's example: a W-2 of $80,000 with $10,000 of related expenses,
 * next to an ordinary $30,000 job (the caraline scenario's identity).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeW2FactKey,
  statutoryBusinessKey,
  type BusinessFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveScheduleCInfo } from "../../../../src/federal/schedule-c/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { caralineScenario as base } from "../../../scenarios/synthetic/caraline/index.js";

const identity = base.facts.filter((fact) => fact.category === "identity");
const template = base.facts[0]!;

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const JOB_KEY = makeW2FactKey("prairie-hardware");
const AGENT_KEY = makeW2FactKey("sunbelt-life");

const job = row("wages", JOB_KEY, {
  owner: "taxpayer",
  employerName: "Prairie Hardware Co",
  employerEin: "00-0000301",
  box1: 30000,
  box2: 2000,
  box3: 30000,
  box5: 30000,
} satisfies W2FactValue);

const agentW2 = (statutoryEmployee: boolean) =>
  row("wages", AGENT_KEY, {
    owner: "taxpayer",
    employerName: "Sunbelt Life Insurance Co",
    employerEin: "00-0000302",
    box1: 80000,
    box2: 9000,
    box3: 80000,
    box5: 80000,
    box13: { statutoryEmployee },
  } satisfies W2FactValue);

const answers = {
  owner: "taxpayer" as const,
  code: "524210",
  accountingMethod: "cash" as const,
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

// The business fact that names the agent's W-2: $10,000 of travel. grossReceipts is not read.
const agentBusiness = (named: string = AGENT_KEY) =>
  row("self_employment", statutoryBusinessKey(AGENT_KEY), {
    ...answers,
    activity: "Life insurance agent",
    statutoryEmployeeW2: named,
    grossReceipts: 0,
    expenses: { travel: 10000 },
  } satisfies BusinessFactValue);

const tuning = row("self_employment", makeBusinessFactKey("tuning"), {
  ...answers,
  activity: "Piano tuning",
  code: "811490",
  grossReceipts: 5000,
} satisfies BusinessFactValue);

function evaluate(facts: TaxFactRow[]) {
  const all = [...identity, ...facts];
  const result = evaluateScenario({
    filing: { id: "statutory-employee", taxYear: base.taxYear },
    facts: all,
    decisions: base.decisions,
    authEmail: null,
  });
  const found = (formId: string, line: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
  const value = (formId: string, line: string) => {
    const each = found(formId, line);
    return each?.ok ? each.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const scheduleC = resolveScheduleCInfo(
    makeResolverInputs({
      facts: all.map(({ key, value: each, category }) => ({ key, value: each, category })),
      decisions: base.decisions,
    }),
  );
  return {
    value,
    found,
    files,
    scheduleC,
    missing: (formId: string) => result.forms.get(formId)?.missingInputs ?? [],
    pending: pendingInputs(result),
  };
}

describe("1040-F23: line 1a leaves out a statutory employee's W-2", () => {
  const run = evaluate([job, agentW2(true), agentBusiness()]);

  it("takes only the ordinary job's box 1 on lines 1a and 1z", () => {
    expect(run.value("form-1040", "line.1a")).toBe(30000);
    expect(run.value("form-1040", "line.1z")).toBe(30000);
  });

  it("keeps both W-2s' federal withholding on line 25a", () => {
    expect(run.value("form-1040", "line.25a")).toBe(11000);
  });

  it("puts the profit, $80,000 less $10,000, on Schedule 1 line 3", () => {
    expect(run.value("schedule-1", "0.line.3")).toBe(70000);
  });

  it("without box 13 checked, line 1a takes both W-2s and no Schedule C files", () => {
    const plain = evaluate([job, agentW2(false)]);
    expect(plain.value("form-1040", "line.1a")).toBe(110000);
    expect(plain.files("schedule-c")).toBe(false);
  });
});

describe("schedule-c-F1: the statutory employee's own Schedule C", () => {
  const run = evaluate([job, agentW2(true), agentBusiness()]);

  it("has the W-2's box 1 on line 1 and line 1's box checked", () => {
    expect(run.files("schedule-c")).toBe(true);
    expect(run.value("schedule-c", "0.line.1")).toBe(80000);
    expect(run.value("schedule-c", "0.line.1_statutory_employee")).toBe(true);
    expect(run.value("schedule-c", "0.line.31")).toBe(70000);
  });

  it("files no Schedule SE: social security and Medicare tax were withheld", () => {
    expect(run.files("schedule-se")).toBe(false);
  });

  it("with no business fact, files the copy with box 1 and asks for the business", () => {
    const asked = evaluate([job, agentW2(true)]);
    expect(asked.value("schedule-c", "0.line.1")).toBe(80000);
    expect(asked.value("schedule-c", "0.line.1_statutory_employee")).toBe(true);
    expect(asked.missing("schedule-c")).toContain(statutoryBusinessKey(AGENT_KEY));
    expect(asked.value("form-1040", "line.1a")).toBe(30000);
  });

  it("keeps self-employment income on a second Schedule C, alone on Schedule SE", () => {
    const both = evaluate([job, agentW2(true), agentBusiness(), tuning]);
    const businesses = both.scheduleC.businesses ?? [];
    expect(businesses.map((business) => business.statutoryEmployeeW2)).toEqual([
      AGENT_KEY,
      undefined,
    ]);
    expect(both.value("schedule-1", "0.line.3")).toBe(75000);
    expect(both.files("schedule-se")).toBe(true);
    expect(both.value("schedule-se", "0.line.2")).toBe(5000);
  });

  it("asks again for a business that names a W-2 without box 13 checked", () => {
    const wrong = evaluate([job, agentW2(false), agentBusiness()]);
    expect(wrong.missing("schedule-c")).toContain(statutoryBusinessKey(AGENT_KEY));
    expect(wrong.value("form-1040", "line.1a")).toBe(110000);
  });
});

describe("8995-a-F4: the statutory employee's profit is QBI", () => {
  const run = evaluate([job, agentW2(true), agentBusiness()]);

  it("files Form 8995 with the Schedule C profit as the row's QBI", () => {
    expect(run.files("form-8995")).toBe(true);
    expect(run.value("form-8995", "0.line.1i_c")).toBe(70000);
    expect(run.value("form-8995", "0.line.2")).toBe(70000);
  });

  it("asks nothing more of a return whose business is answered", () => {
    expect(run.pending.pendingFacts).toEqual([]);
  });
});
