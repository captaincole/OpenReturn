/*
 * More than three trades or businesses on Form 8995-A and Schedule C (Form 8995-A)
 * (irs-8995a-inst-2025::sec::line-16::b01; irs-8995a-schc-face-2025::sec::face-page-1::b01):
 * - Businesses 1–3 print on copy 0 (columns A–C), businesses 4–6 on copy 1 (columns A–C).
 * - Line 16 and Part IV print only on copy 0, with line 16 summing line 15 across
 *   every business on all copies.
 * - Schedule C (Form 8995-A) nets losses across all businesses across copies.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../src/engine.js";
import {
  makeBusinessFactKey,
  makeW2FactKey,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { form8995AScheduleCSpec } from "../../../../src/federal/8995-a-schedule-c/spec.js";
import { form8995ASpec } from "../../../../src/federal/8995-a/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

let catalogA: Catalog;
let catalogC: Catalog;

beforeAll(async () => {
  form8995ASpec.register?.();
  form8995AScheduleCSpec.register?.();
  catalogA = await loadFromFixtures([catalogPath(form8995ASpec)]);
  catalogC = await loadFromFixtures([catalogPath(form8995AScheduleCSpec)]);
});

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function biz(
  slug: string,
  name: string,
  grossReceipts: number,
  w2WagesPaid: number,
  qualifiedPropertyUbia: number,
  expenses: BusinessFactValue["expenses"] = {},
): TaxFactRow {
  return row("self_employment", makeBusinessFactKey(slug), {
    activity: "Consulting",
    name,
    ein: "00-0012345",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts,
    expenses,
    specifiedService: false,
    w2WagesPaid,
    qualifiedPropertyUbia,
    allInvestmentAtRisk: true,
  } satisfies BusinessFactValue);
}

function highWages(box1: number): TaxFactRow {
  const existing = base.facts.find((fact) => fact.key.startsWith("employer."))!;
  return {
    ...existing,
    key: makeW2FactKey("northstar"),
    value: { ...(existing.value as Record<string, unknown>), box1, box3: 176100, box5: box1 },
  };
}

function evaluateWith(wages: number, businesses: TaxFactRow[]) {
  const facts: TaxFactRow[] = [
    ...base.facts.filter((fact) => !fact.key.startsWith("employer.")),
    highWages(wages),
    ...businesses,
    row("other", "prior_year.qbi_loss_carryforward", 0),
    row("other", "prior_year.qbi_reit_ptp_loss_carryforward", 0),
  ];
  const scenario = evaluateScenario({
    filing: { id: "form-8995-a-four-businesses", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = scenario.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  const sharedFor = (skipFormId: string): EvaluateFormSharedState => {
    const shared: EvaluateFormSharedState = {
      fieldResults: new Map(),
      formMustFiles: new Map(),
      settling: true,
    };
    for (const [formId, form] of scenario.forms) {
      shared.formMustFiles.set(formId, form.mustFile);
      if (formId === skipFormId) continue;
      for (const field of form.fields) shared.fieldResults.set(field.fieldId, field.result);
    }
    return shared;
  };
  const copy1A = evaluateForm(
    "form-8995-a",
    { ...scenario.ctx, filingInfo: form8995ASpec.copies!.select(scenario.filingInfo, 1) },
    catalogA,
    sharedFor("form-8995-a"),
  );
  const copy1AValue = (id: string) => {
    const found = copy1A.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  const copy1C = evaluateForm(
    "form-8995-a-schedule-c",
    { ...scenario.ctx, filingInfo: form8995AScheduleCSpec.copies!.select(scenario.filingInfo, 1) },
    catalogC,
    sharedFor("form-8995-a-schedule-c"),
  );
  const copy1CValue = (id: string) => {
    const found = copy1C.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { scenario, value, copy1AValue, copy1CValue };
}

describe("Form 8995-A with four trades or businesses", () => {
  it("sums all four businesses on copy 0 line 16 above threshold and prints business 4 on copy 1", () => {
    // Above single threshold ($197,300 + $50,000 = $247,300): W-2 wage / UBIA limit fully applies.
    const run = evaluateWith(300_000, [
      biz("b1", "Alpha LLC", 40_000, 10_000, 0), // W-2 limit 50% × 10k = 5,000
      biz("b2", "Beta LLC", 40_000, 12_000, 0), // W-2 limit 50% × 12k = 6,000
      biz("b3", "Gamma LLC", 40_000, 8_000, 0), // W-2 limit 50% × 8k = 4,000
      biz("b4", "Delta LLC", 40_000, 20_000, 100_000), // 20% QBI < 50% × 20k = 10,000
    ]);

    expect(form8995ASpec.copies!.count(run.scenario.filingInfo)).toBe(2);
    const l15a = run.value("form-8995-a", "form-8995-a.0.line.15_a") as number;
    const l15b = run.value("form-8995-a", "form-8995-a.0.line.15_b") as number;
    const l15c = run.value("form-8995-a", "form-8995-a.0.line.15_c") as number;
    const l15d = run.copy1AValue("form-8995-a.0.line.15_a") as number;

    expect(l15a).toBe(5000);
    expect(l15b).toBe(6000);
    expect(l15c).toBe(4000);
    expect(l15d).toBeGreaterThan(7000);

    // Copy 0 line 16 combines all four businesses; copy 1 leaves line 16 and Part IV blank.
    expect(run.value("form-8995-a", "form-8995-a.0.line.16")).toBe(l15a + l15b + l15c + l15d);
    expect(run.value("form-8995-a", "form-8995-a.1.line.39")).toBe(l15a + l15b + l15c + l15d);
    expect(run.copy1AValue("form-8995-a.0.part1.business_a_name")).toBe("Delta LLC");
    expect(run.copy1AValue("form-8995-a.0.part1.business_b_name")).toBeUndefined();
    expect(run.copy1AValue("form-8995-a.0.line.16")).toBeUndefined();
    expect(run.copy1AValue("form-8995-a.1.line.39")).toBeUndefined();
  });

  it("nets losses across four businesses on Schedule C copies and carries business 4 adjusted QBI to Form 8995-A", () => {
    const run = evaluateWith(300_000, [
      biz("b1", "Loss Co", 0, 0, 0, { supplies: 30_000 }),
      biz("b2", "Gain 1", 60_000, 40_000, 0),
      biz("b3", "Gain 2", 60_000, 40_000, 0),
      biz("b4", "Gain 3", 60_000, 40_000, 0),
    ]);

    expect(form8995AScheduleCSpec.copies!.count(run.scenario.filingInfo)).toBe(2);
    expect(
      run.value("form-8995-a-schedule-c", "form-8995-a-schedule-c.0.line.3_total_losses"),
    ).toBe(30_000);
    expect(run.copy1CValue("form-8995-a-schedule-c.0.line.1_name_a")).toBe("Gain 3");
    expect(run.copy1CValue("form-8995-a-schedule-c.0.line.1_col_b_loss_netting_a")).toBe(10_000);
    expect(run.copy1CValue("form-8995-a-schedule-c.0.line.3_total_losses")).toBeUndefined();

    // Form 8995-A copy 1 business A takes copy 1 Schedule C adjusted QBI, and line 16 sums all 4.
    const l15b = run.value("form-8995-a", "form-8995-a.0.line.15_b") as number;
    const l15c = run.value("form-8995-a", "form-8995-a.0.line.15_c") as number;
    const l15d = run.copy1AValue("form-8995-a.0.line.15_a") as number;
    expect(l15d).toBe(l15b);
    expect(run.value("form-8995-a", "form-8995-a.0.line.16")).toBe(l15b + l15c + l15d);
  });

  it("applies Part III phase-in reduction to a fourth business on copy 1", () => {
    // Single phase-in range: $197,300 to $247,300. Total income ~$235k -> taxable ~$220k (in range).
    const run = evaluateWith(195_000, [
      biz("b1", "Unit 1", 10_000, 0, 0),
      biz("b2", "Unit 2", 10_000, 0, 0),
      biz("b3", "Unit 3", 10_000, 0, 0),
      biz("b4", "Unit 4", 10_000, 0, 0),
    ]);

    const l15a = run.value("form-8995-a", "form-8995-a.0.line.15_a") as number;
    const l15d = run.copy1AValue("form-8995-a.0.line.15_a") as number;
    // All four identical businesses get the exact same Part III phased-in QBI component (> 0, < 20% QBI).
    expect(l15a).toBeGreaterThan(0);
    expect(l15d).toBe(l15a);
    expect(run.value("form-8995-a", "form-8995-a.0.line.16")).toBe(4 * l15a);
  });
});
