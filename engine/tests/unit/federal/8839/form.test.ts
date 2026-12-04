/*
 * Form 8839 on a whole return: who files, the answers it asks for, its gaps,
 * and the lines that take its results (Form 1040 lines 1f and 30, Schedule 3
 * line 6c). The synthetic isolde scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  ADOPTION_KEYS,
  PUERTO_RICO_RESIDENCE_KEY,
  makeAdoptionChildFactKey,
  makeDependentFactKey,
  makeGovernmentPaymentsFactKey,
  makeSCorporationK1FactKey,
  makeW2FactKey,
  type AdoptionChildFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  creditLimitOf,
  socialSecurityWithExclusion,
} from "../../../../src/federal/8839/results.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { isoldeScenario as base } from "../../../scenarios/synthetic/isolde/index.js";

const isAdoption = (fact: TaxFactRow) => fact.key.startsWith("adoption.");
const W2_KEY = makeW2FactKey("larkspur-biomedical");
const baseW2 = base.facts.find((fact) => fact.key === W2_KEY)!;
/* Lower wages keep these returns under the phase-out: AGI 198,000 with no adoption. */
const lowWages = (box12: W2FactValue["box12"]): TaxFactRow => ({
  ...baseW2,
  value: { ...(baseW2.value as W2FactValue), box1: 100_000, box12 },
});
const withoutCodeT = lowWages([]);
const withCodeT = lowWages([{ code: "T", amount: 15_500 }]);
/* The base return with no adoption facts and no code T. */
const plainFacts = base.facts
  .filter((fact) => !isAdoption(fact))
  .map((fact) => (fact.key === W2_KEY ? withoutCodeT : fact));

const row = (key: string, value: unknown): TaxFactRow => ({
  ...baseW2,
  id: `f-${key}`,
  category: "dependents",
  key,
  value,
});
const childFact = (slug: string, value: Partial<AdoptionChildFactValue>) =>
  row(makeAdoptionChildFactKey(slug), {
    firstName: "Kit",
    lastName: "Albescu",
    birthYear: 2022,
    ...value,
  });
const carryforward = (amount: number) => row(ADOPTION_KEYS.creditCarryforward, amount);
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
    filing: { id: "form-8839-test", taxYear: base.taxYear },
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
  const reason = (formId: string, id: string) => {
    const found = field(formId, id) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported ? found.reason : undefined;
  };
  /* The gap a blank line is behind (gapsOnRead.ts). */
  const behind = (formId: string, id: string) =>
    (field(formId, id) as { behindGap?: { fieldId: string; reason: string } } | undefined)
      ?.behindGap;
  return { files, value, reason, behind, pending: pendingInputs(result) };
}

describe("no adoption facts: nothing changes", () => {
  const run = evaluate(plainFacts);
  it("Form 8839 does not file", () => expect(run.files("form-8839")).toBe(false));
  // Form 1040 (2026-12-02): without Form 8839, lines 1f and 30 are blank, not gaps.
  it("1040 lines 1f and 30 are blank", () => {
    expect(run.reason("form-1040", "line.1f")).toBeUndefined();
    expect(run.value("form-1040", "line.1f")).toBeUndefined();
    expect(run.reason("form-1040", "line.30")).toBeUndefined();
    expect(run.value("form-1040", "line.30")).toBeUndefined();
  });
  it("Schedule 3 does not file", () => expect(run.files("schedule-3")).toBe(false));
  it("line 9 is wages and interest only", () =>
    expect(run.value("form-1040", "line.9")).toBe(198_000));
});

describe("who files", () => {
  it("a child fact files the form and Schedule 3", () => {
    const run = evaluate([
      ...plainFacts,
      childFact("kit", { finalYear: 2025, expensesPaid2025: 4_000 }),
      carryforward(0),
    ]);
    expect([run.files("form-8839"), run.files("schedule-3")]).toEqual([true, true]);
    expect(run.value("form-8839", "0.line.5_qualified_adoption_expenses_child_1")).toBe(4_000);
  });

  it("a carryforward alone files the form", () => {
    const run = evaluate([...plainFacts, carryforward(900)]);
    expect(run.files("form-8839")).toBe(true);
    expect(run.value("form-8839", "0.line.15_credit_carryforward_prior_years")).toBe(900);
    expect(run.value("form-8839", "0.line.18_nonrefundable_adoption_credit")).toBe(900);
    expect(run.value("schedule-3", "0.line.6c")).toBe(900);
  });

  it("code T alone files the form; with no child, Part III and 1040 line 1f are unsupported", () => {
    const run = evaluate([
      ...plainFacts.filter((fact) => fact.key !== W2_KEY),
      withCodeT,
      carryforward(0),
    ]);
    expect(run.files("form-8839")).toBe(true);
    expect(run.reason("form-8839", "1.line.23_total_employer_benefits")).toMatch(
      /no adoption child/,
    );
    expect(run.reason("form-1040", "line.1f")).toMatch(/no adoption child/);
  });

  it("an explicit decision false still wins", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8839", false),
    ]);
    expect(run.files("form-8839")).toBe(false);
    expect(run.reason("form-1040", "line.30")).toBeUndefined();
    expect(run.value("form-1040", "line.30")).toBeUndefined();
  });
});

describe("answers", () => {
  it("asks for the carryforward when the form files", () => {
    const run = evaluate([
      ...plainFacts,
      childFact("kit", { finalYear: 2025, expensesPaid2025: 4_000 }),
    ]);
    expect(run.pending.pendingFacts).toContain(ADOPTION_KEYS.creditCarryforward);
    expect(run.value("form-8839", "0.line.15_credit_carryforward_prior_years")).toBeUndefined();
    expect(run.value("form-8839", "0.line.13_refundable_adoption_credit")).toBe(4_000);
  });

  it("asks whether the employer has a program for a special needs child with no code T", () => {
    const special = childFact("kit", { specialNeeds: true, finalYear: 2025 });
    const waits = evaluate([...plainFacts, special, carryforward(0)]);
    expect(waits.pending.pendingFacts).toContain(ADOPTION_KEYS.employerHasQualifiedProgram);
    const yes = evaluate([
      ...plainFacts,
      special,
      carryforward(0),
      row(ADOPTION_KEYS.employerHasQualifiedProgram, true),
    ]);
    expect(yes.value("form-8839", "1.line.24_smaller_of_21_or_22_child_1")).toBe(17_280);
    expect(yes.value("form-8839", "1.line.31_line_30_more_than_23_yes")).toBe(true);
    expect(yes.value("form-1040", "line.1f")).toBeLessThan(0);
    const no = evaluate([
      ...plainFacts,
      special,
      carryforward(0),
      row(ADOPTION_KEYS.employerHasQualifiedProgram, false),
    ]);
    expect(no.value("form-8839", "1.line.23_total_employer_benefits")).toBeUndefined();
    expect(no.value("form-8839", "0.line.5_qualified_adoption_expenses_child_1")).toBe(17_280);
  });

  it("married filing separately waits for the lived-apart answer, and false is a gap", () => {
    const mfs = base.decisions.map((each) =>
      each.decisionKey === "decisions.scope.filing_status"
        ? { ...each, decision: "married_filing_separately" }
        : each,
    );
    const waits = evaluate(base.facts, mfs);
    expect(waits.pending.pendingFacts).toContain(ADOPTION_KEYS.marriedSeparatelyTreatedAsUnmarried);
    expect(waits.value("form-8839", "0.line.13_refundable_adoption_credit")).toBeUndefined();
    const gap = evaluate(
      [...base.facts, row(ADOPTION_KEYS.marriedSeparatelyTreatedAsUnmarried, false)],
      mfs,
    );
    expect(gap.reason("form-8839", "0.line.13_refundable_adoption_credit")).toMatch(
      /Married filing separately/,
    );
  });
});

describe("gaps", () => {
  it("a foreign child not final is unsupported, and so are 1040 lines 1f and 30", () => {
    const run = evaluate([
      ...base.facts,
      childFact("kit", { foreign: true, expensesPaid2025: 3_000 }),
    ]);
    expect(run.reason("form-8839", "0.line.13_refundable_adoption_credit")).toMatch(
      /foreign child/,
    );
    expect(run.reason("form-1040", "line.30")).toMatch(/foreign child/);
    expect(run.reason("form-1040", "line.1f")).toMatch(/foreign child/);
  });

  // Line 31 is Form 1040 line 1f, so AGI and the credit's phase-out read its gap (gapsOnRead.ts).
  it("code T with two children and no split is a gap in Part III, and the credit that reads AGI is blank behind it", () => {
    const facts = [
      ...plainFacts.filter((fact) => fact.key !== W2_KEY),
      withCodeT,
      childFact("kit", { finalYear: 2025, expensesPaid2025: 1_000 }),
      childFact("lee", { finalYear: 2025, expensesPaid2025: 1_000 }),
      carryforward(0),
    ];
    const run = evaluate(facts);
    expect(run.reason("form-8839", "1.line.31_taxable_benefits")).toMatch(/code T is one total/);
    expect(run.value("form-8839", "0.line.13_refundable_adoption_credit")).toBeUndefined();
    expect(run.reason("form-8839", "0.line.13_refundable_adoption_credit")).toBeUndefined();
    expect(run.behind("form-8839", "0.line.13_refundable_adoption_credit")?.fieldId).toBe(
      "form-1040.line.1f",
    );
  });

  it("more than three children: the columns are unsupported, the totals count every child", () => {
    const kids = ["a", "b", "c", "d"].map((slug) =>
      childFact(slug, { finalYear: 2025, expensesPaid2025: 1_000 }),
    );
    const run = evaluate([...plainFacts, ...kids, carryforward(0)]);
    expect(run.reason("form-8839", "0.line.1_row1_col_a_first")).toMatch(/More than three/);
    expect(run.reason("form-8839", "0.line.6_smaller_of_4_or_5_child_1")).toMatch(
      /More than three/,
    );
    expect(run.value("form-8839", "0.line.12_total_line_11a")).toBe(4_000);
    expect(run.value("form-1040", "line.30")).toBe(4_000);
  });

  it("Worksheet B: a Schedule 8812 qualifying child makes line 17 unsupported", () => {
    const info = {
      mustFile: { "form-8839": { decisionKey: "x", value: true, derivation: undefined } },
      adoptionChildren: [],
      adoptionCarryforward: 1_000,
      adoptionPartII: "applies" as const,
    };
    const reader = {
      "form-1040.line.11b": 100_000,
      "form-1040.line.18": 9_000,
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
    };
    const limit = creditLimitOf(reader, info);
    expect(limit && "unsupported" in limit ? limit.reason : limit).toMatch(/Worksheet B/);
    const noChild = creditLimitOf(
      { ...reader, "schedule-8812.0.line.4_qualifying_children_under_17": 0 },
      info,
    );
    expect(noChild).toEqual({ line17: 1_000, line18: 1_000 });
  });

  it("social security benefits with Part III: 1040 line 6b and 8839 line 25 are unsupported", () => {
    const info = {
      mustFile: { "form-8839": { decisionKey: "x", value: true, derivation: undefined } },
      adoptionPartIII: "applies" as const,
      socialSecurityBenefits: 12_000,
    };
    expect(socialSecurityWithExclusion(info)).toBe(true);
    expect(socialSecurityWithExclusion({ ...info, socialSecurityBenefits: undefined })).toBe(false);
  });
});

describe("the receiving lines (the isolde scenario)", () => {
  const run = evaluate(base.facts);
  it("1040 line 1f is 8839 line 31; line 30 is line 13; Schedule 3 line 6c is line 18", () => {
    expect(run.value("form-1040", "line.1f")).toBe(
      run.value("form-8839", "1.line.31_taxable_benefits"),
    );
    expect(run.value("form-1040", "line.30")).toBe(
      run.value("form-8839", "0.line.13_refundable_adoption_credit"),
    );
    expect(run.value("schedule-3", "0.line.6c")).toBe(
      run.value("form-8839", "0.line.18_nonrefundable_adoption_credit"),
    );
  });
  it("8839 line 7 is 1040 line 11b", () =>
    expect(run.value("form-8839", "0.line.7_modified_adjusted_gross_income")).toBe(
      run.value("form-1040", "line.11b"),
    ));
});

describe("Worksheet B on a whole return (isolde plus a daughter under 17)", () => {
  const daughter = row(makeDependentFactKey("hazel"), {
    firstName: "Hazel",
    lastName: "Albescu",
    ssn: "400-00-1234",
    relationship: "Daughter",
    dob: "03/14/2020",
    monthsLivedWithYou: 12,
    livedInUs: true,
    usCitizenOrResident: true,
  });
  const run = evaluate([...base.facts, daughter]);
  it("Schedule 3 line 6c and Schedule 8812 line 13 are both unsupported", () => {
    expect(run.value("schedule-8812", "0.line.4_qualifying_children_under_17")).toBe(1);
    expect(run.reason("schedule-3", "0.line.6c")).toMatch(/Worksheet B/);
    expect(run.value("schedule-8812", "0.line.13_credit_limit_worksheet_a")).toBeUndefined();
    expect(run.reason("schedule-8812", "0.line.13_credit_limit_worksheet_a")).toMatch(
      /Worksheet B line 15 needs Schedule 3 line 6c/,
    );
  });
  it("with no adoption facts, the daughter's line 13 is a number", () => {
    const plain = evaluate([...plainFacts, daughter]);
    expect(typeof plain.value("schedule-8812", "0.line.13_credit_limit_worksheet_a")).toBe(
      "number",
    );
  });
});

/*
 * 8839-F1: line 17 is the Credit Limit Worksheet's line 5, which subtracts
 * "the total of any amounts from Form 1040 or Form 1040-SR, line 19*;
 * Schedule 3 (Form 1040), lines 1 through 4, 5b, 6d, 6f, 6g, 6l, and 6m"
 * (irs-8839-inst-2025::sec::credit-limit-worksheet-line-17::b01). A credit
 * that waits is not 0.
 */
describe("line 17 waits while a credit before it waits", () => {
  /* A parent with no gross income stated: the credit for other dependents waits. */
  const parent = row(makeDependentFactKey("mara"), {
    firstName: "Mara",
    lastName: "Albescu",
    ssn: "400-00-4321",
    relationship: "Mother",
    dob: "03/14/1950",
    monthsLivedWithYou: 12,
    livedInUs: true,
    usCitizenOrResident: true,
  });

  it("Form 1040 line 19 waits: lines 17 and 18 and Schedule 3 line 6c are blank", () => {
    const run = evaluate([...plainFacts, carryforward(900), parent]);
    expect(run.files("schedule-8812")).toBe(true);
    expect(run.value("form-1040", "line.19")).toBeUndefined();
    expect(run.value("form-8839", "0.line.17_credit_limit_worksheet_amount")).toBeUndefined();
    expect(run.value("form-8839", "0.line.18_nonrefundable_adoption_credit")).toBeUndefined();
    expect(run.value("schedule-3", "0.line.6c")).toBeUndefined();
  });

  it("with the answer, line 17 is figured again", () => {
    const answered = row(makeDependentFactKey("mara"), {
      ...(parent.value as object),
      grossIncome: 0,
    });
    const run = evaluate([...plainFacts, carryforward(900), answered]);
    expect(run.value("form-1040", "line.19")).toBe(500);
    expect(run.value("form-8839", "0.line.17_credit_limit_worksheet_amount")).toBe(900);
  });
});

/*
 * 8839-F10: the MAGI Worksheet—Line 25 adds "the amount from Schedule 1
 * (Form 1040), line 10" (irs-8839-inst-2025::sec::modified-adjusted-gross-income-magi-worksheet-line-25::b01).
 * While Schedule 1 line 10 waits, line 25 waits; it is not figured with 0.
 */
describe("line 25 waits while Schedule 1 line 10 waits", () => {
  /* A state refund with no answer about the 2024 itemized deduction: Schedule 1 line 10 waits. */
  const refund = {
    ...row(makeGovernmentPaymentsFactKey("state-tax-board", "2025"), {
      payerName: "State Tax Board",
      box2: 4_000,
    }),
    category: "other",
  };
  const facts = [
    ...plainFacts.filter((fact) => fact.key !== W2_KEY),
    withCodeT,
    childFact("kit", { finalYear: 2025, expensesPaid2025: 0 }),
    carryforward(0),
    refund,
  ];

  it("lines 25 and 31 and Form 1040 line 1f are blank", () => {
    const run = evaluate(facts);
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value("schedule-1", "0.line.10")).toBeUndefined();
    expect(run.value("form-8839", "1.line.25_modified_agi")).toBeUndefined();
    expect(run.value("form-8839", "1.line.31_taxable_benefits")).toBeUndefined();
    expect(run.value("form-1040", "line.1f")).toBeUndefined();
  });
});

/*
 * 8839-F8: line 7 is "Form 1040 ... line 11b, increased by the total of any:
 * Exclusion of income from Puerto Rico" (irs-8839-inst-2025::sec::line-7::b01),
 * and the MAGI Worksheet adds "Any exclusion of income from Puerto Rico"
 * (::modified-adjusted-gross-income-magi-worksheet-line-25::b02).
 */
describe("the Puerto Rico exclusion on lines 7 and 25", () => {
  const residence = (value: Record<string, unknown>) => ({
    ...row(PUERTO_RICO_RESIDENCE_KEY, {
      excludedGrossIncome: 50_000,
      socialSecurityTaxWithheld: 0,
      medicareTaxWithheld: 0,
      ...value,
    }),
    category: "foreign",
  });

  it("line 7 adds the excluded income", () => {
    const facts = [
      ...plainFacts,
      childFact("kit", { finalYear: 2025, expensesPaid2025: 4_000 }),
      carryforward(0),
    ];
    const without = evaluate(facts);
    const agi = without.value("form-1040", "line.11b") as number;
    expect(without.value("form-8839", "0.line.7_modified_adjusted_gross_income")).toBe(agi);
    const resident = evaluate([...facts, residence({ excludedIncome: 50_000 })]);
    expect(resident.value("form-8839", "0.line.7_modified_adjusted_gross_income")).toBe(
      (resident.value("form-1040", "line.11b") as number) + 50_000,
    );
  });

  it("line 25 adds it, and waits while it is missing", () => {
    const facts = [
      ...plainFacts.filter((fact) => fact.key !== W2_KEY),
      withCodeT,
      childFact("kit", { finalYear: 2025, expensesPaid2025: 0 }),
      carryforward(0),
    ];
    const without = evaluate(facts).value("form-8839", "1.line.25_modified_agi") as number;
    const resident = evaluate([...facts, residence({ excludedIncome: 50_000 })]);
    expect(resident.value("form-8839", "1.line.25_modified_agi")).toBe(without + 50_000);
    const waiting = evaluate([...facts, residence({})]);
    expect(waiting.value("form-8839", "1.line.25_modified_agi")).toBeUndefined();
  });
});

/*
 * 8839-F2: "You can't exclude employer-provided adoption benefits if your
 * employer is an S corporation in which you own more than 2% of the stock"
 * (irs-8839-inst-2025::sec::general-instructions::b03; DECISION 8839-1).
 */
describe("benefits from an S corporation owned more than 2%", () => {
  const ownEin = (baseW2.value as W2FactValue).employerEin;
  const k1 = (allocationPercent: number | undefined) => ({
    ...row(makeSCorporationK1FactKey("larkspur"), {
      form: "1120-S",
      entityName: "Larkspur Biomedical Inc",
      entityEin: ownEin,
      boxes: [],
      allocationPercent,
    }),
    category: "k1",
  });
  const facts = [
    ...plainFacts.filter((fact) => fact.key !== W2_KEY),
    withCodeT,
    childFact("kit", { finalYear: 2025, expensesPaid2025: 0 }),
    carryforward(0),
  ];

  it("a 100% shareholder excludes nothing: line 31 and Form 1040 line 1f are the benefits", () => {
    const run = evaluate([...facts, k1(100)]);
    expect(run.value("form-8839", "1.line.22_employer_benefits_received_child_1")).toBe(15_500);
    expect(run.value("form-8839", "1.line.30_total_excluded_benefits")).toBe(0);
    expect(run.value("form-8839", "1.line.31_taxable_benefits")).toBe(15_500);
    expect(run.value("form-1040", "line.1f")).toBe(15_500);
  });

  it("a 2% shareholder excludes them; a missing percentage waits", () => {
    expect(
      evaluate([...facts, k1(2)]).value("form-8839", "1.line.30_total_excluded_benefits"),
    ).toBe(15_500);
    const waiting = evaluate([...facts, k1(undefined)]);
    expect(waiting.pending.pendingFacts).toContain(makeSCorporationK1FactKey("larkspur"));
    expect(waiting.value("form-8839", "1.line.30_total_excluded_benefits")).toBeUndefined();
  });
});

/*
 * 8839-F4: an eligible child is "Any child under age 18" or "Any disabled
 * person" (irs-8839-inst-2025::sec::general-instructions::b05; section 23(d)(2)).
 */
describe("a child 18 or older all year", () => {
  const adult = (value: Partial<AdoptionChildFactValue>) =>
    childFact("kit", { birthYear: 2005, finalYear: 2025, expensesPaid2025: 10_000, ...value });

  it("is no eligible child when not disabled: no credit", () => {
    const run = evaluate([...plainFacts, adult({ disabled: false }), carryforward(0)]);
    expect(run.value("form-8839", "0.line.5_qualified_adoption_expenses_child_1")).toBeUndefined();
    expect(run.value("form-1040", "line.30")).toBeUndefined();
    expect(run.value("schedule-3", "0.line.6c")).toBeUndefined();
  });

  it("waits for the disability answer, and a disabled adult is eligible", () => {
    const waiting = evaluate([...plainFacts, adult({}), carryforward(0)]);
    expect(waiting.pending.pendingFacts).toContain(makeAdoptionChildFactKey("kit"));
    const disabled = evaluate([...plainFacts, adult({ disabled: true }), carryforward(0)]);
    expect(disabled.value("form-8839", "0.line.5_qualified_adoption_expenses_child_1")).toBe(
      10_000,
    );
  });

  it("a child who turned 18 in 2025 is eligible for the amounts stated", () => {
    const run = evaluate([...plainFacts, adult({ birthYear: 2007 }), carryforward(0)]);
    expect(run.value("form-8839", "0.line.5_qualified_adoption_expenses_child_1")).toBe(10_000);
  });
});
