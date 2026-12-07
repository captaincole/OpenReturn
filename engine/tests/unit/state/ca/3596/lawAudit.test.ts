/*
 * Law-audit findings 3596-F1 to 3596-F4 (docs/law-audit/fixes/3596.md):
 * - F1: Form 540 2EZ filers claiming CalEITC file FTB 3596 by default.
 * - F2: return_preparer.paid_preparer triggers FTB 3596 (requesting both
 *   ca_eitc_due_diligence facts while keeping line 1 sourced from its own fact),
 *   without filing FTB 3596 on paid-prepared returns with no CalEITC.
 * - F3: FTB 3596 files by its lines (filesWhenItsLines) instead of cross-form
 *   filesOnlyWithAmountOn: covers FTB 3514 line 22 / Form 540NR, keeps gaps and
 *   waits visible, omits YCTC-only / no-EITC returns, and never overrides an
 *   explicit decisions.scope.must_file_3596 decision.
 * - F4: line 8 treats Schedule SE church employee income ($108.28+, not exempt
 *   under Form 4029 or a social security agreement) as reported self-employment
 *   income for the taxpayer (and spouse on a joint return).
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_EITC_DUE_DILIGENCE_KEYS,
  CA_FILING_STATUS_KEY,
  EIC_KEYS,
  RETURN_PREPARER_KEY,
  SELF_EMPLOYMENT_TAX_KEYS,
  SPOUSE_KEYS,
  selfEmploymentTaxKeysFor,
  type CaEitcDueDiligenceFactValue,
  type DependentFactValue,
  type ReturnPreparerFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import {
  FTB_3514_EITC_LINE,
  FTB_3514_PART_YEAR_EITC_LINE,
  form3596LinesVerdict,
} from "../../../../../src/state/ca/3596/whoFilesByLines.js";
import { ok, type DerivationResult } from "../../../../../src/types.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { faolainScenario as base } from "../../../../scenarios/synthetic/faolain/index.js";
import { jarnaScenario } from "../../../../scenarios/synthetic/jarna/index.js";
import { malindScenario } from "../../../../scenarios/synthetic/malind/index.js";
import { mezarScenario } from "../../../../scenarios/synthetic/mezar/index.js";

const { preparer: PREPARER_KEY, answers: ANSWERS_KEY } = CA_EITC_DUE_DILIGENCE_KEYS;
const STATED = (key: string) => base.facts.find((fact) => fact.key === key)?.value;
const ANSWERS = STATED(ANSWERS_KEY) as CaEitcDueDiligenceFactValue;
const BUSINESS_KEY = base.facts.find((fact) => fact.key.startsWith("business."))!.key;
const W2_KEY = base.facts.find((fact) => fact.key.startsWith("employer."))!.key;
const W2_VALUE = STATED(W2_KEY) as W2FactValue;
const CHILD_KEY = base.facts.find((fact) => fact.key.startsWith("dependent."))!.key;
const CHILD_VALUE = STATED(CHILD_KEY) as DependentFactValue;

const SIGNING_PREPARER: ReturnPreparerFactValue = {
  name: "Lorin Haddix",
  ptin: "P01234521",
  phone: "415-555-0142",
  firmName: "Haddix Tax Studio",
  firmAddress: "900 Valencia St, San Francisco, CA 94110",
  firmEin: "12-3456599",
};

const row = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "law-audit test",
  createdAt: "2026-12-07T00:00:00Z",
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

function withDecisions(
  changes: Record<string, unknown>,
  decisions: AIDecisionRow[] = base.decisions,
): AIDecisionRow[] {
  const kept = decisions.filter((each) => !(each.decisionKey in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => decision(key, value));
  return [...kept, ...added];
}

function withFacts(
  changes: Record<string, unknown>,
  facts: TaxFactRow[] = base.facts,
  categoryOf: (key: string) => string = (key) =>
    key.startsWith("self_employment.") ? "self_employment" : "other",
): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(key, value, categoryOf(key)));
  return [...kept, ...added];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3596-law-audit", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-3596", id);
  return {
    files,
    field,
    value,
    line,
    missing: result.forms.get("form-3596")?.missingInputs ?? [],
    pending: pendingInputs(result).pendingFacts,
    mustFileDerivation: result.forms.get("form-3596")?.mustFileDerivation,
  };
}

describe("3596-F1: Form 540 2EZ filers claiming CalEITC file FTB 3596", () => {
  it("files FTB 3596 when decisions.scope.must_file_540_2ez = true without must_file_ca_540", () => {
    const facts = withFacts({
      [BUSINESS_KEY]: null,
      [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: false,
    });
    const decisions = withDecisions({
      "decisions.scope.must_file_ca_540": null,
      "decisions.scope.must_file_540_2ez": true,
    });
    const run = evaluate(facts, decisions);
    expect(run.files("form-540")).toBe(false);
    expect(run.files("form-540-2ez")).toBe(true);
    expect(run.files("form-3514")).toBe(true);
    expect(run.value("form-540-2ez", "1.line.23a_eitc")).toBeGreaterThan(0);
    expect(run.files("form-3596")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files FTB 3596 on Form 540 2EZ when must_file_ca_540 is false and must_file_540_2ez is true", () => {
    const facts = withFacts({ [BUSINESS_KEY]: null });
    const decisions = withDecisions({
      "decisions.scope.must_file_ca_540": false,
      "decisions.scope.must_file_540_2ez": true,
    });
    const run = evaluate(facts, decisions);
    expect(run.files("form-540-2ez")).toBe(true);
    expect(run.files("form-3596")).toBe(true);
  });
});

describe("3596-F2: return_preparer.paid_preparer triggers FTB 3596", () => {
  it("files FTB 3596 and asks for both due-diligence facts when only return_preparer.paid_preparer is stated", () => {
    const facts = withFacts({
      [PREPARER_KEY]: null,
      [ANSWERS_KEY]: null,
      [RETURN_PREPARER_KEY]: SIGNING_PREPARER,
    });
    const run = evaluate(facts);
    expect(run.files("form-3596")).toBe(true);
    expect(run.missing).toEqual([PREPARER_KEY, ANSWERS_KEY]);
    expect(run.pending).toEqual(expect.arrayContaining([PREPARER_KEY, ANSWERS_KEY]));
    // Line 1 stays sourced from ca_eitc_due_diligence.preparer, never copied from return_preparer.paid_preparer.
    expect(run.line("0.line.1a_preparer_name")).toBeUndefined();
    expect(run.line("0.line.1b_preparer_ptin")).toBeUndefined();
  });

  it("triggers FTB 3596 on Form 540 2EZ with return_preparer.paid_preparer", () => {
    const facts = withFacts({
      [BUSINESS_KEY]: null,
      [PREPARER_KEY]: null,
      [ANSWERS_KEY]: null,
      [RETURN_PREPARER_KEY]: SIGNING_PREPARER,
    });
    const decisions = withDecisions({
      "decisions.scope.must_file_ca_540": null,
      "decisions.scope.must_file_540_2ez": true,
    });
    const run = evaluate(facts, decisions);
    expect(run.files("form-540-2ez")).toBe(true);
    expect(run.files("form-3596")).toBe(true);
    expect(run.missing).toEqual([PREPARER_KEY, ANSWERS_KEY]);
  });

  it("does not file FTB 3596 on paid-prepared returns with no CalEITC (jarna, mezar, malind)", () => {
    for (const scenario of [jarnaScenario, mezarScenario, malindScenario]) {
      const result = evaluateScenario({
        filing: { id: `form-3596-${scenario.name}`, taxYear: scenario.taxYear },
        facts: scenario.facts,
        decisions: scenario.decisions,
        authEmail: null,
      });
      const form3596 = result.forms.get("form-3596");
      expect(form3596?.mustFile, scenario.name).toMatchObject({ ok: true, value: false });
      expect(pendingInputs(result).pendingFacts, scenario.name).not.toContain(PREPARER_KEY);
      expect(pendingInputs(result).pendingFacts, scenario.name).not.toContain(ANSWERS_KEY);
    }
  });
});

describe("3596-F3: filesWhenItsLines handles Form 540NR, gaps, waits, YCTC-only, and explicit decisions", () => {
  it("keeps FTB 3596 filed on Form 540NR when FTB 3514 line 22 hits PART_YEAR_GAP", () => {
    const decisions = withDecisions({
      "decisions.scope.ca_residency": "part_year",
      "decisions.scope.must_file_ca_540": false,
      "decisions.scope.must_file_540nr": true,
      "decisions.scope.must_file_3514": true,
    });
    const run = evaluate(base.facts, decisions);
    expect(run.field("form-3514", "2.line.22_part_year_resident_eitc")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.files("form-3596")).toBe(true);
  });

  it("keeps FTB 3596 filed on Form 540NR when low-income part-year return hits Form 540NR line 85 FTB 3514 gap", () => {
    const facts = withFacts({
      [PREPARER_KEY]: null,
      [ANSWERS_KEY]: null,
      [RETURN_PREPARER_KEY]: SIGNING_PREPARER,
    });
    const decisions = withDecisions({
      "decisions.scope.ca_residency": "part_year",
      "decisions.scope.must_file_ca_540": false,
      "decisions.scope.must_file_540nr": true,
    });
    const run = evaluate(facts, decisions);
    expect(run.field("form-540nr", "2.line.85_eitc")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.files("form-3596")).toBe(true);
    expect(run.missing).toEqual([PREPARER_KEY, ANSWERS_KEY]);
  });

  it("keeps FTB 3596 filed when FTB 3514 line 20 is unsupported (combat pay gap) and preserves missingInputs", () => {
    const combatW2: W2FactValue = {
      ...W2_VALUE,
      box12: [{ code: "Q", amount: 1200 }],
    };
    const facts = withFacts(
      {
        [W2_KEY]: combatW2,
        [PREPARER_KEY]: null,
        [ANSWERS_KEY]: null,
        [RETURN_PREPARER_KEY]: SIGNING_PREPARER,
      },
      base.facts,
      (key) => (key === W2_KEY ? "wages" : "other"),
    );
    const run = evaluate(facts);
    expect(run.field("form-3514", "1.line.20_ca_eitc")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.files("form-3596")).toBe(true);
    expect(run.missing).toEqual([PREPARER_KEY, ANSWERS_KEY]);
    expect(run.pending).toEqual(expect.arrayContaining([PREPARER_KEY, ANSWERS_KEY]));
  });

  it("keeps FTB 3596 filed while FTB 3514 line 20 waits and FTB 3596 has own missing inputs", () => {
    const facts = withFacts({
      [EIC_KEYS.nonresidentAlien]: null,
      [PREPARER_KEY]: null,
      [ANSWERS_KEY]: null,
      [RETURN_PREPARER_KEY]: SIGNING_PREPARER,
    });
    const run = evaluate(facts);
    expect(run.files("form-3514")).toBe(true);
    expect(run.field("form-3514", "1.line.20_ca_eitc")?.ok).toBe(false);
    expect(run.files("form-3596")).toBe(true);
    expect(run.pending).toEqual(
      expect.arrayContaining([EIC_KEYS.nonresidentAlien, PREPARER_KEY, ANSWERS_KEY]),
    );
  });

  it("omits FTB 3596 on a YCTC-only zero-earned-income return (caEitcOutcome is NONE)", () => {
    const youngChild: DependentFactValue = { ...CHILD_VALUE, dob: "06/14/2022" };
    const facts = withFacts(
      {
        [W2_KEY]: null,
        [BUSINESS_KEY]: null,
        [CHILD_KEY]: youngChild,
        [PREPARER_KEY]: null,
        [ANSWERS_KEY]: null,
        [RETURN_PREPARER_KEY]: SIGNING_PREPARER,
      },
      base.facts,
      (key) => (key === CHILD_KEY ? "dependents" : "other"),
    );
    const run = evaluate(facts);
    expect(run.files("form-3514")).toBe(true);
    expect(run.files("form-3596")).toBe(false);
    expect(run.pending).not.toContain(PREPARER_KEY);
    expect(run.pending).not.toContain(ANSWERS_KEY);
  });

  it("never overrides explicit decisions.scope.must_file_3596 = true even with no EITC", () => {
    const highW2: W2FactValue = {
      ...W2_VALUE,
      box1: 60000,
      box3: 60000,
      box5: 60000,
      box16: 60000,
    };
    const facts = withFacts({ [W2_KEY]: highW2 }, base.facts, (key) =>
      key === W2_KEY ? "wages" : "other",
    );
    const run = evaluate(facts, withDecisions({ "decisions.scope.must_file_3596": true }));
    expect(run.files("form-3514")).toBe(false);
    expect(run.files("form-3596")).toBe(true);
  });

  it("keeps FTB 3596 filed on an RDP couple where FTB 3514 line 20 hits withRdpPartnerGaps", () => {
    const facts = withFacts({ [CA_FILING_STATUS_KEY]: "married_filing_jointly" });
    const run = evaluate(facts);
    expect(run.field("form-3514", "1.line.20_ca_eitc")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.files("form-3596")).toBe(true);
  });

  it("form3596LinesVerdict evaluates FTB 3514 line 22 directly (positive, zero, and gap)", () => {
    const info = {
      form3596MayFile: true,
      mustFile: {
        "form-3514": {
          decisionKey: "decisions.scope.must_file_3514",
          value: true,
          derivation: undefined,
        },
      },
    };
    const lookup = (map: Record<string, DerivationResult<unknown>>) => (id: string) => map[id];
    expect(
      form3596LinesVerdict(
        lookup({
          [FTB_3514_EITC_LINE]: ok(1200, "test", []),
          [FTB_3514_PART_YEAR_EITC_LINE]: ok(600, "test", []),
        }),
        info,
      ),
    ).toBe("files");
    expect(
      form3596LinesVerdict(
        lookup({
          [FTB_3514_EITC_LINE]: ok(1200, "test", []),
          [FTB_3514_PART_YEAR_EITC_LINE]: ok(0, "test", []),
        }),
        info,
      ),
    ).toBe("does_not_file");
    expect(
      form3596LinesVerdict(
        lookup({
          [FTB_3514_PART_YEAR_EITC_LINE]: {
            ok: false,
            reason: "part-year",
            unsupported: true,
          },
        }),
        info,
      ),
    ).toBe("gap");
  });
});

describe("3596-F4: line 8 includes Schedule SE church employee income", () => {
  const wageOnlyFacts = withFacts({ [BUSINESS_KEY]: null });

  it("treats church employee income of $108.28 or more as reported self-employment income", () => {
    const facts = withFacts(
      { [SELF_EMPLOYMENT_TAX_KEYS.churchEmployeeIncome]: 108.28 },
      wageOnlyFacts,
    );
    const run = evaluate(facts);
    expect(run.files("schedule-se")).toBe(true);
    expect(run.files("form-3596")).toBe(true);
    expect(run.line("0.line.8_asked_self_employment_questions")).toBe("yes");
    expect(run.missing).toEqual([]);

    const { askedSelfEmploymentQuestions: _, ...answersWithoutLine8 } = ANSWERS;
    const unanswered = evaluate(withFacts({ [ANSWERS_KEY]: answersWithoutLine8 }, facts));
    expect(unanswered.missing).toEqual([ANSWERS_KEY]);
    expect(unanswered.line("0.line.8_asked_self_employment_questions")).toBeUndefined();
  });

  it("checks N/A when church employee income is below $108.28", () => {
    const facts = withFacts(
      { [SELF_EMPLOYMENT_TAX_KEYS.churchEmployeeIncome]: 108.27 },
      wageOnlyFacts,
    );
    const run = evaluate(facts);
    expect(run.files("schedule-se")).toBe(false);
    expect(run.line("0.line.8_asked_self_employment_questions")).toBe("not_applicable");
  });

  it("checks N/A when church employee income is exempt under Form 4029 or a social security agreement", () => {
    const form4029 = evaluate(
      withFacts(
        {
          [SELF_EMPLOYMENT_TAX_KEYS.churchEmployeeIncome]: 5000,
          [SELF_EMPLOYMENT_TAX_KEYS.form4029Approved]: true,
        },
        wageOnlyFacts,
      ),
    );
    expect(form4029.line("0.line.8_asked_self_employment_questions")).toBe("not_applicable");

    const ssAgreement = evaluate(
      withFacts(
        {
          [SELF_EMPLOYMENT_TAX_KEYS.churchEmployeeIncome]: 5000,
          [SELF_EMPLOYMENT_TAX_KEYS.socialSecurityAgreementExempt]: true,
        },
        wageOnlyFacts,
      ),
    );
    expect(ssAgreement.line("0.line.8_asked_self_employment_questions")).toBe("not_applicable");
  });

  it("includes spouse church employee income on a joint return and ignores it on a non-joint return", () => {
    const spouseKeys = selfEmploymentTaxKeysFor("spouse");
    const nonJoint = evaluate(withFacts({ [spouseKeys.churchEmployeeIncome]: 500 }, wageOnlyFacts));
    expect(nonJoint.line("0.line.8_asked_self_employment_questions")).toBe("not_applicable");

    const jointFacts = withFacts(
      {
        [SPOUSE_KEYS.firstName]: "Cael",
        [SPOUSE_KEYS.lastName]: "Dorvane",
        [SPOUSE_KEYS.ssn]: "400-00-0598",
        [SPOUSE_KEYS.dob]: "04/12/1989",
        [spouseKeys.churchEmployeeIncome]: 500,
      },
      wageOnlyFacts,
      (key) => (key.startsWith("self_employment.") ? "self_employment" : "identity"),
    );
    const joint = evaluate(
      jointFacts,
      withDecisions({ "decisions.scope.filing_status": "married_filing_jointly" }),
    );
    expect(joint.files("form-3596")).toBe(true);
    expect(joint.line("0.line.8_asked_self_employment_questions")).toBe("yes");
  });
});
