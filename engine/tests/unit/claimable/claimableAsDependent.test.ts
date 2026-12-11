/*
 * Decision claimable-1: whether someone can claim the filer is asked only when
 * the return shows a sign (under 24 at the end of 2025, retired on permanent
 * and total disability, or an income bound under $5,200), and the lines that
 * read the answer wait for it. The alejandro scenario (single, California, one
 * W-2) is the base; each test changes his age, his wages or his answer.
 */

import { describe, expect, it } from "vitest";
import {
  claimableAsDependent,
  statedClaimable,
} from "../../../src/claimable/claimableAsDependent.js";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  EIC_KEYS,
  ELDERLY_OR_DISABLED_KEYS,
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
  type W2FactValue,
} from "../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../src/index.js";
import { makeResolverInputs } from "../../../src/resolverInputs.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { alejandroScenario as base } from "../../scenarios/alejandro/index.js";
import {
  FORM,
  SINGLE,
  evaluate as evaluate8889,
  answer as hsaAnswer,
  taxpayer as hsaTaxpayer,
  noCodeW,
} from "../federal/8889/harness.js";

const TAXPAYER_KEY = CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer;
const SPOUSE_KEY = CA_DEPENDENT_OF_ANOTHER_KEYS.spouse;
const BORN_2005 = "03/15/2005";
const BORN_1985 = "03/15/1985";

interface Changes {
  dob?: string;
  /* W-2 box 1, 3, 5 and 16. */
  wages?: number;
  /* The filer's line 6 answer; undefined leaves it out. */
  claimable?: boolean;
  extra?: TaxFactRow[];
}

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function factsWith({ dob, wages, claimable, extra = [] }: Changes): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => fact.key !== TAXPAYER_KEY)
    .map((fact) => {
      if (fact.key === "identity.dob" && dob !== undefined) return { ...fact, value: dob };
      if (fact.category !== "wages" || wages === undefined) return fact;
      const w2 = fact.value as W2FactValue;
      return { ...fact, value: { ...w2, box1: wages, box3: wages, box5: wages, box16: wages } };
    });
  const answer = claimable === undefined ? [] : [row("other", TAXPAYER_KEY, claimable)];
  return [...kept, ...answer, ...extra];
}

function evaluate(changes: Changes, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "claimable-as-dependent-test", taxYear: base.taxYear },
    facts: factsWith(changes),
    decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { value, missing, pending: pendingInputs(result).pendingFacts };
}

const inputsOf = (changes: Changes, decisions: AIDecisionRow[] = base.decisions) =>
  makeResolverInputs({ facts: factsWith(changes), decisions });

const jointDecisions = (): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: "decisions.scope.filing_status",
    decision: "married_filing_jointly",
    rationale: "test",
  }),
];

describe("the sign (claimable-1)", () => {
  it("a 20-year-old with no answer is asked", () => {
    const found = claimableAsDependent(inputsOf({ dob: BORN_2005 }), false);
    expect(found).toEqual({
      taxpayer: undefined,
      spouse: undefined,
      waits: true,
      question: { [TAXPAYER_KEY]: undefined },
    });
  });

  it("a 40-year-old with $100,000 of wages is not asked", () => {
    const found = claimableAsDependent(inputsOf({ dob: BORN_1985 }), false);
    expect(found.waits).toBe(false);
    expect(found.question).toEqual({});
  });

  it("under 24 at the end of 2025: born January 2, 2002 is asked, January 1, 2002 is 24", () => {
    expect(claimableAsDependent(inputsOf({ dob: "01/02/2002" }), false).waits).toBe(true);
    expect(claimableAsDependent(inputsOf({ dob: "01/01/2002" }), false).waits).toBe(false);
  });

  it("an income bound under $5,200 asks a 40-year-old; $10,000 of wages does not", () => {
    expect(claimableAsDependent(inputsOf({ dob: BORN_1985, wages: 1000 }), false).waits).toBe(true);
    expect(claimableAsDependent(inputsOf({ dob: BORN_1985, wages: 10_000 }), false).waits).toBe(
      false,
    );
  });

  it("a filer retired on permanent and total disability is asked at any age", () => {
    const disabled = row("other", ELDERLY_OR_DISABLED_KEYS.taxpayerRetiredOnDisability, true);
    const found = claimableAsDependent(inputsOf({ dob: BORN_1985, extra: [disabled] }), false);
    expect(found.question).toEqual({ [TAXPAYER_KEY]: undefined });
  });

  it("a joint return asks the spouse who shows a sign", () => {
    const spouseDob = row("identity", SPOUSE_KEYS.dob, BORN_2005);
    const found = claimableAsDependent(
      inputsOf({ dob: BORN_1985, extra: [spouseDob] }, jointDecisions()),
      true,
    );
    expect(found.question).toEqual({ [SPOUSE_KEY]: undefined });
  });

  it("another form's answer is the answer: the EIC's no settles it on a single return", () => {
    const no = row("other", EIC_KEYS.claimableAsDependent, false);
    const found = claimableAsDependent(inputsOf({ dob: BORN_2005, extra: [no] }), false);
    expect(found).toMatchObject({ taxpayer: false, waits: false, question: {} });
  });

  it("Schedule 1 line 21's 'not claimed' does not answer it; 'claimed' is a yes", () => {
    const notClaimed = row("other", STUDENT_LOAN_KEYS.claimedAsDependent, false);
    expect(
      claimableAsDependent(inputsOf({ dob: BORN_2005, extra: [notClaimed] }), false).waits,
    ).toBe(true);
    const claimed = row("other", STUDENT_LOAN_KEYS.claimedAsDependent, true);
    expect(statedClaimable(inputsOf({ dob: BORN_1985, extra: [claimed] }), false).taxpayer).toBe(
      true,
    );
  });
});

describe("a 20-year-old with $10,000 of wages (Form 1040 and Form 540)", () => {
  it("no answer: asked on both returns, and the deductions and line 7 wait", () => {
    const run = evaluate({ dob: BORN_2005, wages: 10_000 });
    expect(run.missing("form-1040")).toContain(TAXPAYER_KEY);
    expect(run.missing("form-540")).toContain(TAXPAYER_KEY);
    expect(run.pending).toContain(TAXPAYER_KEY);
    expect(run.value("form-1040", "line.12a_you_as_dependent")).toBeUndefined();
    expect(run.value("form-1040", "line.12e")).toBeUndefined();
    expect(run.value("form-540", "line.7_personal_exemption_count")).toBeUndefined();
    expect(run.value("form-540", "line.18_deductions")).toBeUndefined();
  });

  it("yes: the dependents' worksheet ($10,000 + $450) and no personal exemption credit", () => {
    const run = evaluate({ dob: BORN_2005, wages: 10_000, claimable: true });
    expect(run.pending).not.toContain(TAXPAYER_KEY);
    expect(run.value("form-1040", "line.12a_you_as_dependent")).toBe(true);
    expect(run.value("form-1040", "line.12e")).toBe(10_450);
    expect(run.value("form-540", "header.claimed_as_dependent")).toBe(true);
    expect(run.value("form-540", "line.7_personal_exemption_count")).toBe(0);
    // California's worksheet: the smaller of $10,450 and the chart's $5,706.
    expect(run.value("form-540", "line.18_deductions")).toBe(5706);
  });

  it("no: the full amounts", () => {
    const run = evaluate({ dob: BORN_2005, wages: 10_000, claimable: false });
    expect(run.pending).not.toContain(TAXPAYER_KEY);
    expect(run.value("form-1040", "line.12e")).toBe(15_750);
    expect(run.value("form-540", "line.7_personal_exemption_count")).toBe(1);
    expect(run.value("form-540", "line.18_deductions")).toBe(5706);
  });
});

describe("other filers", () => {
  it("a 40-year-old with $100,000 of wages is not asked and takes the full amounts", () => {
    const run = evaluate({ dob: BORN_1985 });
    expect(run.pending).not.toContain(TAXPAYER_KEY);
    expect(run.value("form-1040", "line.12e")).toBe(15_750);
    expect(run.value("form-540", "line.7_personal_exemption_count")).toBe(1);
    expect(run.value("form-540", "line.18_deductions")).toBe(5706);
  });

  it("a 40-year-old with $1,000 of wages is asked; a yes gives $1,450 on both returns", () => {
    const waiting = evaluate({ dob: BORN_1985, wages: 1000 });
    expect(waiting.pending).toContain(TAXPAYER_KEY);
    expect(waiting.value("form-1040", "line.12e")).toBeUndefined();
    expect(waiting.value("form-540", "line.18_deductions")).toBeUndefined();
    const yes = evaluate({ dob: BORN_1985, wages: 1000, claimable: true });
    expect(yes.value("form-1040", "line.12e")).toBe(1450);
    expect(yes.value("form-540", "line.18_deductions")).toBe(1450);
  });
});

describe("Form 8889 line 3 (a dependent is not an eligible individual)", () => {
  const hsa = (dob: string, claimable?: boolean) => [
    ...noCodeW,
    hsaAnswer("identity.dob", dob, "identity"),
    hsaAnswer(hsaTaxpayer.coverageType, "self-only"),
    hsaAnswer(hsaTaxpayer.coverageMonths, 12),
    hsaAnswer(hsaTaxpayer.ownContributions, 2000),
    ...(claimable === undefined ? [] : [hsaAnswer(TAXPAYER_KEY, claimable, "other")]),
  ];
  const LINE_3 = "0.line.3_annual_hsa_contribution_limit";

  it("a 21-year-old with no answer: asked, and line 3 waits", () => {
    const run = evaluate8889(hsa("04/04/2004"), [SINGLE]);
    expect(run.missing()).toContain(TAXPAYER_KEY);
    expect(run.value(FORM, LINE_3)).toBeUndefined();
  });

  it("the same filer answering no: the self-only limit", () => {
    const run = evaluate8889(hsa("04/04/2004", false), [SINGLE]);
    expect(run.missing()).not.toContain(TAXPAYER_KEY);
    expect(run.value(FORM, LINE_3)).toBe(4300);
  });
});
