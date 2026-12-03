/*
 * Law-audit findings 8889-F1, F2 and F6 (docs/law-audit/fixes/8889.md), each
 * with the finding's dollar example. The synthetic carlinya scenario is the
 * base, as in form.test.ts.
 */

import { describe, expect, it } from "vitest";
import {
  HSA_FAMILY_LIMIT_SHARE_KEY,
  SPOUSE_KEYS,
  hsaKeysFor,
  makeHsaDistributionFactKey,
  makeTaxFavoredAccountsFactKey,
  makeW2FactKey,
  type HsaDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5329FilingInfo } from "../../../../src/federal/5329/filingInfo.js";
import type { Form8889FilingInfo, HsaHolder } from "../../../../src/federal/8889/filingInfo.js";
import { form8889Lines } from "../../../../src/federal/8889/results.js";
import { evaluateScenario } from "../../../../src/index.js";
import type { ScheduleCaFilingInfo } from "../../../../src/state/ca/schedule-ca/filingInfo.js";
import { partIIStatedBindings } from "../../../../src/state/ca/schedule-ca/partIIStated.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { carlinyaScenario as base } from "../../../scenarios/synthetic/carlinya/index.js";

const FORM = "form-8889";
const taxpayer = hsaKeysFor("taxpayer");
const spouse = hsaKeysFor("spouse");
const template = base.facts.find((fact) => fact.category === "hsa")!;
const TAXPAYER_W2 = makeW2FactKey("inland-basin-water");
const SPOUSE_W2 = makeW2FactKey("palouse-freight");
const SA_KEY = makeHsaDistributionFactKey("evergreen-hsa", "code-1");

const answer = (key: string, value: unknown, category = "hsa"): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});
const SINGLE = decisionRow({
  userId: base.userId,
  taxYear: base.taxYear,
  key: "decisions.scope.filing_status",
  decision: "single",
  rationale: "test",
});

/* Carlinya's return with every HSA fact replaced by `facts`. */
function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = []) {
  const replaced = new Set(facts.map((fact) => fact.key));
  const kept = base.facts.filter(
    (fact) =>
      !replaced.has(fact.key) && fact.category !== "hsa" && fact.key !== HSA_FAMILY_LIMIT_SHARE_KEY,
  );
  const replacedDecisions = new Set(decisions.map((row) => row.decisionKey));
  const result = evaluateScenario({
    filing: { id: "form-8889-law-audit", taxYear: base.taxYear },
    facts: [...kept, ...facts],
    decisions: [
      ...base.decisions.filter((row) => !replacedDecisions.has(row.decisionKey)),
      ...decisions,
    ],
    authEmail: null,
  });
  const info = result.filingInfo as Form8889FilingInfo & Form5329FilingInfo;
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const copies = (info.hsaHolders ?? []).map((holder) => form8889Lines(info, holder));
  const missing = () => info.missingInputs?.[FORM] ?? [];
  return { value, copies, missing, info };
}

const w2WithCodeW = (key: string, amount: number): TaxFactRow => {
  const row = base.facts.find((fact) => fact.key === key)!;
  return { ...row, value: { ...(row.value as W2FactValue), box12: [{ code: "W", amount }] } };
};
/* Both W-2s with no box 12, so line 9 is blank. */
const noCodeW = [w2WithCodeW(TAXPAYER_W2, 0), w2WithCodeW(SPOUSE_W2, 0)].map((row) => ({
  ...row,
  value: { ...(row.value as W2FactValue), box12: [] },
}));
const born1985 = [
  answer("identity.dob", "04/04/1985", "identity"),
  answer(SPOUSE_KEYS.dob, "05/05/1985", "identity"),
];

describe("8889-F1: one Form 8889 for each spouse, each with its own limit", () => {
  /* Each spouse self-only all year with $3,000 of code W; the taxpayer also put in $1,000. */
  const run = evaluate([
    ...born1985,
    w2WithCodeW(TAXPAYER_W2, 3000),
    w2WithCodeW(SPOUSE_W2, 3000),
    answer(taxpayer.coverageType, "self-only"),
    answer(taxpayer.coverageMonths, 12),
    answer(taxpayer.ownContributions, 1000),
    answer(spouse.coverageType, "self-only"),
    answer(spouse.coverageMonths, 12),
    answer(spouse.ownContributions, 0),
  ]);

  it("the taxpayer's form: line 3 $4,300, line 9 $3,000, line 12 $1,300, line 13 $1,000", () => {
    const [mine, theirs] = run.copies;
    expect(mine["0.line.3_annual_hsa_contribution_limit"]).toBe(4300);
    expect(mine["0.line.9_employer_contributions"]).toBe(3000);
    expect(mine["0.line.12_subtract_line11_from_line8"]).toBe(1300);
    expect(mine["0.line.13_hsa_deduction"]).toBe(1000);
    expect(theirs["0.line.9_employer_contributions"]).toBe(3000);
    expect(theirs["0.line.13_hsa_deduction"]).toBe(0);
  });

  it("Schedule 1 line 13 adds line 13 of both forms: $1,000", () => {
    expect(run.value("schedule-1", "1.line.13")).toBe(1000);
  });

  it("the spouse's own excess contribution is line 47 of the spouse's Form 5329", () => {
    const excess = evaluate([
      ...born1985,
      w2WithCodeW(TAXPAYER_W2, 3000),
      w2WithCodeW(SPOUSE_W2, 3000),
      answer(taxpayer.coverageType, "self-only"),
      answer(taxpayer.coverageMonths, 12),
      answer(taxpayer.ownContributions, 1000),
      answer(spouse.coverageType, "self-only"),
      answer(spouse.coverageMonths, 12),
      answer(spouse.ownContributions, 2000),
      answer(makeTaxFavoredAccountsFactKey("spouse"), { hsaYearEndValue: 9000 }, "retirement"),
    ]);
    const filers = excess.info.form5329Filers ?? [];
    const lewin = filers.find((filer) => filer.owner === "spouse");
    expect(lewin?.accounts.partVII).toMatchObject({
      kind: "lines",
      lines: { excess2025: 700, total: 700, tax: 42 },
    });
  });
});

describe("8889-F1: Schedule CA line 4 column C takes line 15 of both forms", () => {
  const holder = (owner: HsaHolder["owner"], box1: number): HsaHolder => ({
    owner,
    coverageType: "self-only",
    coverageMonths: 12,
    ownContributions: 0,
    distributionsTotal: box1,
    distributionsAllQualified: true,
    age55: false,
    age65: "not_reached",
  });
  const info = {
    filingStatus: "married_filing_jointly",
    mustFile: { "form-8889": { ok: true, value: true } },
    hsaHolders: [holder("taxpayer", 1000), holder("spouse", 3000)],
  } as unknown as ScheduleCaFilingInfo;
  /* $2,000 on line 1, a $4,000 floor, no federal deduction: column C is $2,000 + $4,000 − $4,000. */
  const form = {
    "schedule-a.0.line.17_total_itemized_deductions": 20000,
    "4.page2.medical_agi_threshold": 4000,
    "4.page2.medical_dental_expenses": 2000,
    "4.page2.medical_line4_federal": 0,
    "form-8889.0.line.15_qualified_medical_expenses": 1000,
  };

  it("the HSA-paid expenses are $1,000 + $3,000", () => {
    const line4 = partIIStatedBindings["4.page2.medical_line4_additions"]!;
    expect((line4 as (f: unknown, i: unknown) => unknown)(form, info)).toBe(2000);
  });
});

describe("8889-F2: the last-month rule on line 3", () => {
  /* Self-only HDHP from July 1 through December, under 55, $4,300 put in outside payroll. */
  const july = (facts: TaxFactRow[]) =>
    evaluate(
      [
        ...noCodeW,
        answer("identity.dob", "04/04/1985", "identity"),
        answer(taxpayer.coverageType, "self-only"),
        answer(taxpayer.coverageMonths, 6),
        answer(taxpayer.ownContributions, 4300),
        ...facts,
      ],
      [SINGLE],
    );

  it("eligible on December 1: line 3 and line 13 are $4,300", () => {
    const run = july([answer(taxpayer.eligibleOnDecember1, true)]);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(4300);
    expect(run.value(FORM, "0.line.13_hsa_deduction")).toBe(4300);
  });

  it("not eligible on December 1: the months prorate, $2,150", () => {
    const run = july([answer(taxpayer.eligibleOnDecember1, false)]);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(2150);
    expect(run.missing()).not.toContain(taxpayer.eligibleOnDecember1);
  });

  it("with fewer than 12 months and no answer, line 3 waits and the answer is asked", () => {
    const run = july([]);
    expect(run.missing()).toContain(taxpayer.eligibleOnDecember1);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBeUndefined();
  });

  /* Eligible all 12 months, family for 1 of them. */
  const changed = (facts: TaxFactRow[]) =>
    evaluate(
      [
        ...noCodeW,
        answer("identity.dob", "04/04/1985", "identity"),
        answer(taxpayer.coverageMonths, 12),
        answer(taxpayer.familyCoverageMonths, 1),
        answer(taxpayer.ownContributions, 0),
        ...facts,
      ],
      [SINGLE],
    );

  it("12 months, family on December 1: eligible all year, so line 3 is $8,550 (rule 4)", () => {
    const run = changed([
      answer(taxpayer.coverageType, "family"),
      answer(taxpayer.decemberCoverageType, "family"),
    ]);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(8550);
    expect(run.missing()).not.toContain(taxpayer.eligibleOnDecember1);
  });

  it("family in January only: line 3 is the worksheet, (8,550 + 11 × 4,300) ÷ 12 = $4,654", () => {
    const run = changed([
      answer(taxpayer.coverageType, "family"),
      answer(taxpayer.decemberCoverageType, "self-only"),
    ]);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(4654);
  });

  it("line 1 family after a change asks for the December 1 coverage; line 1 self-only does not", () => {
    const family = changed([answer(taxpayer.coverageType, "family")]);
    expect(family.missing()).toContain(taxpayer.decemberCoverageType);
    expect(family.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBeUndefined();
    const selfOnly = changed([answer(taxpayer.coverageType, "self-only")]);
    expect(selfOnly.missing()).not.toContain(taxpayer.decemberCoverageType);
    expect(selfOnly.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(4654);
  });
});

describe("8889-F6: part of the distributions paid qualified medical expenses", () => {
  const sa: HsaDistributionFactValue = {
    ...(base.facts.find((fact) => fact.key === SA_KEY)!.value as HsaDistributionFactValue),
    box1: 5000,
  };
  const run = (facts: TaxFactRow[]) =>
    evaluate(
      [
        ...noCodeW,
        answer("identity.dob", "04/04/1960", "identity"),
        answer(taxpayer.coverageType, "self-only"),
        answer(taxpayer.coverageMonths, 12),
        answer(taxpayer.ownContributions, 0),
        answer(taxpayer.distributionsAllQualified, false),
        answer(SA_KEY, sa),
        ...facts,
      ],
      [SINGLE],
    );

  it("$4,000 of $5,000 paid them: line 15 $4,000, line 16 $1,000", () => {
    const stated = run([answer(taxpayer.qualifiedMedicalExpensesPaid, 4000)]);
    expect(stated.value(FORM, "0.line.15_qualified_medical_expenses")).toBe(4000);
    expect(stated.value(FORM, "0.line.16_taxable_hsa_distributions")).toBe(1000);
  });

  it("a 'no' with no amount asks for the part that paid them", () => {
    expect(run([]).missing()).toContain(taxpayer.qualifiedMedicalExpensesPaid);
  });

  it("line 15 is never more than line 14c", () => {
    const over = run([answer(taxpayer.qualifiedMedicalExpensesPaid, 6000)]);
    expect(over.value(FORM, "0.line.15_qualified_medical_expenses")).toBe(5000);
    expect(over.value(FORM, "0.line.16_taxable_hsa_distributions")).toBe(0);
  });
});
