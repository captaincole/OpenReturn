/*
 * Schedule A (Form 8992) reads a CFC's line 6, name and reference ID from its
 * Form 5471 and separate Schedule I-1 when those answers are stated
 * (federal/8992-schedule-a/sources.ts). The synthetic alliandre scenario is
 * the base: Kaasveld's shares are stated, its line 6 is Schedule I-1's.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  type CfcTestedItemValue,
  type ForeignCorporationFactValue,
  type ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alliandreScenario as base } from "../../../scenarios/synthetic/alliandre/index.js";

const FORM = "form-8992-schedule-a";
const SLUG = "kaasveld-precisie";
const SHARES = makeCfcTestedItemFactKey(SLUG);
const CORPORATION = makeForeignCorporationFactKey(SLUG);
const SCHEDULE_I_1 = makeForeignCorporationPartFactKey(
  SLUG,
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
);

const valueOf = <T>(key: string) => base.facts.find((fact) => fact.key === key)!.value as T;
const shares = valueOf<CfcTestedItemValue>(SHARES);
const corporation = valueOf<ForeignCorporationFactValue>(CORPORATION);
const testedIncome = valueOf<ForeignCorporationTestedIncomeValue>(SCHEDULE_I_1);

/* The base facts with one fact's value replaced; null drops it. */
function withFact(key: string, value: unknown, facts: TaxFactRow[] = base.facts): TaxFactRow[] {
  return facts.flatMap((fact) => {
    if (fact.key !== key) return [fact];
    return value === null ? [] : [{ ...fact, value }];
  });
}

function evaluate(facts: TaxFactRow[] = base.facts) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-sources-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const missing = result.filingInfo.missingInputs?.[FORM] ?? [];
  return { value, isGap, missing };
}

describe("a CFC with Schedule I-1 answers (irs-8992-inst-2025::sec::schedule-a::b03)", () => {
  it("columns (a) to (c) come from Form 5471 and Schedule I-1 line 6; the shares from the fact", () => {
    const { value, missing } = evaluate();
    expect(missing).toEqual([]);
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld Precisie B.V.");
    expect(value(FORM, "0.line.row_1_col_b")).toBe("KAASVELD2016");
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
    expect(value(FORM, "0.line.row_1_col_e")).toBe(172686);
    expect(value("schedule-1", "0.line.8o")).toBe(149322);
  });

  it("a name and reference ID stated in the fact are not read: Form 5471's print", () => {
    const facts = withFact(SHARES, { ...shares, name: "Other Name B.V.", referenceId: "OTHER1" });
    const { value } = evaluate(facts);
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld Precisie B.V.");
    expect(value(FORM, "0.line.row_1_col_b")).toBe("KAASVELD2016");
  });

  it("Schedule I-1's answers move column (c): a tested loss moves it to column (d)", () => {
    const loss = { ...testedIncome, allocableDeductions: 4300000 };
    const facts = withFact(SCHEDULE_I_1, loss, withFact(SHARES, { proRataShare: 16930 }));
    const { value } = evaluate(facts);
    // 4,200,000 − 4,300,000 = −100,000 euros; ÷ 0.886 = −112,867.
    expect(value(FORM, "0.line.row_1_col_c")).toBeUndefined();
    expect(value(FORM, "0.line.row_1_col_d")).toBe(112867);
    expect(value(FORM, "0.line.row_1_col_f")).toBe(16930);
  });

  it("line 6 stated in the fact and equal to Schedule I-1 to the dollar: Schedule I-1 is read", () => {
    const { value } = evaluate(withFact(SHARES, { ...shares, testedIncomeOrLoss: 1151241.6 }));
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
    expect(value("schedule-1", "0.line.8o")).toBe(149322);
  });

  it("line 6 stated in the fact and different: a gap that names both, on Form 8992 and line 8o too", () => {
    const { isGap } = evaluate(withFact(SHARES, { ...shares, testedIncomeOrLoss: 1000000 }));
    expect(isGap(FORM, "0.line.row_1_col_c")).toBe(true);
    expect(isGap("form-8992", "0.part2.5_gilti")).toBe(true);
    expect(isGap("schedule-1", "0.line.8o")).toBe(true);
  });

  it("no shares stated: the row waits for the fact", () => {
    const { missing, value } = evaluate(withFact(SHARES, {}));
    expect(missing).toEqual([SHARES]);
    expect(value("schedule-1", "0.line.8o")).toBeUndefined();
  });

  it("a share above the CFC's own Schedule I-1 amount waits for the fact again", () => {
    const { missing } = evaluate(withFact(SHARES, { ...shares, proRataShareOfQbai: 2500000 }));
    expect(missing).toEqual([SHARES]);
  });

  it("Schedule I-1 with no rate for its year: Schedule A shows the gap", () => {
    const fiscal = { ...corporation, periodBeginning: "2024-12-01", periodEnding: "2025-11-30" };
    const { isGap } = evaluate(withFact(CORPORATION, fiscal));
    expect(isGap(FORM, "0.line.row_1_col_c")).toBe(true);
  });
});

describe("a CFC with no Schedule I-1 answers keeps its fact as the source", () => {
  it("Schedule I-1 answers not stated: the fact's own line 6 and name print", () => {
    const stated = {
      ...shares,
      name: "Kaasveld (stated)",
      referenceId: "KV1",
      testedIncomeOrLoss: 1151242,
    };
    const facts = withFact(SCHEDULE_I_1, null, withFact(SHARES, stated));
    const { value } = evaluate(facts);
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld (stated)");
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
  });

  it("no Form 5471 fact at all: the same", () => {
    const stated = {
      ...shares,
      name: "Kaasveld (stated)",
      referenceId: "KV1",
      testedIncomeOrLoss: 500000,
    };
    const facts = withFact(CORPORATION, null, withFact(SHARES, stated));
    const { value, missing } = evaluate(facts);
    expect(missing).toEqual([]);
    expect(value(FORM, "0.line.row_1_col_c")).toBe(500000);
  });
});
