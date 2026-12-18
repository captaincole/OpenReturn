/*
 * Form 7205 and Form 7220: a row that checks column 1(d) for the prevailing
 * wage and apprenticeship requirements needs a Form 7220 that covers it
 * (federal/7205/form7220.ts). The synthetic niall scenario is the base: row A
 * claims the increased amount and its Form 7220 is stated.
 */

import { describe, expect, it } from "vitest";
import {
  makeEnergyEfficientBuildingFactKey,
  type EnergyEfficientBuildingFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form7220Need } from "../../../../src/federal/7205/form7220.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  annexRetrofit,
  BUILDINGS,
  PRINT_SHOP_PWA_KEY,
  printShopBuilding,
  printShopPwa,
} from "../../../scenarios/synthetic/niall/facts.js";
import { niallScenario as base } from "../../../scenarios/synthetic/niall/index.js";

const [SHOP, , ANNEX] = BUILDINGS.map(([slug]) => makeEnergyEfficientBuildingFactKey(slug));

const LINE_3 = "0.line.3_total_section_179d_deduction";
const ROW_A_2K = "0.line.2_row_a_section_179d_deduction_col_k";
const LINE_27A = "0.line.27a";
const LINE_31 = "0.line.31";

/* The base facts with each fact for a key replaced (undefined drops it). */
const factsWith = (changes: Record<string, unknown>): TaxFactRow[] =>
  base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7205-7220-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) =>
    (value(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true ||
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { value, isGap, missing, files };
}

/* Row A's base amount: 0.58 + 2 × 0.16 = 0.90 per square foot, × 12,000. */
const ROW_A_BASE = 10_800;
const ROW_A_INCREASED = 57_840;
const ROWS_B_AND_C = 5_600 + 2_500;

describe("a row that claims the increased amount", () => {
  it("is figured with the Form 7220 that covers it", () => {
    const out = evaluate(base.facts);
    expect(out.value("form-7205", ROW_A_2K)).toBe(ROW_A_INCREASED);
    expect(out.value("form-7205", LINE_3)).toBe(ROW_A_INCREASED + ROWS_B_AND_C);
    expect(out.files("form-7220")).toBe(true);
    expect(out.missing("form-7205")).toEqual([]);
  });

  it("waits for its Form 7220 and names the fact", () => {
    const out = evaluate(factsWith({ [PRINT_SHOP_PWA_KEY]: undefined }));
    expect(out.files("form-7205")).toBe(true);
    expect(out.missing("form-7205")).toEqual([PRINT_SHOP_PWA_KEY]);
    expect(out.value("form-7205", LINE_3)).toBeUndefined();
    // The waiting row places nothing on Schedule C; row C stays.
    expect(out.value("schedule-c", LINE_27A)).toBe(2_500);
  });

  it("is a gap when the return files no Form 7220", () => {
    const out = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7220", false),
    ]);
    expect(out.isGap("form-7205", ROW_A_2K)).toBe(true);
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
    expect(out.isGap("schedule-c", LINE_31)).toBe(true);
    expect(out.missing("form-7205")).toEqual([]);
  });

  it("is a gap with no Form 7220 when the return files none", () => {
    const out = evaluate(factsWith({ [PRINT_SHOP_PWA_KEY]: undefined }), [
      ...base.decisions,
      decision("decisions.scope.must_file_7220", false),
    ]);
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
    expect(out.missing("form-7205")).toEqual([]);
  });

  it("is a gap when its Form 7220 checks another form on line 6", () => {
    const out = evaluate(
      factsWith({ [PRINT_SHOP_PWA_KEY]: { ...printShopPwa, claimedOn: "8908" } }),
    );
    expect(out.isGap("form-7205", ROW_A_2K)).toBe(true);
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
  });
});

describe("the beginning-of-construction exception", () => {
  const begun2022: EnergyEfficientBuildingFactValue = {
    ...printShopBuilding,
    installationBegan: "2022-11-14",
  };

  it("needs no Form 7220 for an installation begun before January 29, 2023", () => {
    const out = evaluate(factsWith({ [SHOP]: begun2022, [PRINT_SHOP_PWA_KEY]: undefined }));
    expect(out.missing("form-7205")).toEqual([]);
    expect(out.value("form-7205", ROW_A_2K)).toBe(ROW_A_INCREASED);
    expect(out.files("form-7220")).toBe(false);
  });

  it("a property placed in service before January 29, 2023 needs no date", () => {
    const placed2023 = { ...annexRetrofit, increasedAmountCriteriaMet: true };
    const early = { ...placed2023, placedInService: "2023-01-20" };
    expect(form7220Need({ key: ANNEX!, value: early })).toBe("not_needed");
    expect(form7220Need({ key: ANNEX!, value: placed2023 })).toBe("waits");
    expect(
      form7220Need({
        key: SHOP!,
        value: { ...printShopBuilding, installationBegan: "2023-01-29" },
      }),
    ).toBe("needed");
  });

  it("with no installation date the row waits on its building fact, not a Form 7220", () => {
    const undated = { ...printShopBuilding, installationBegan: undefined };
    const out = evaluate(factsWith({ [SHOP]: undated, [PRINT_SHOP_PWA_KEY]: undefined }));
    expect(out.missing("form-7205")).toEqual([SHOP]);
    expect(out.value("form-7205", LINE_3)).toBeUndefined();
    expect(out.files("form-7220")).toBe(false);
  });

  it("an installation date from January 29, 2023 then asks for the Form 7220", () => {
    const out = evaluate(factsWith({ [PRINT_SHOP_PWA_KEY]: undefined }));
    expect(out.missing("form-7205")).toEqual([PRINT_SHOP_PWA_KEY]);
  });
});

describe("a row that does not claim the increased amount", () => {
  it("is figured at the base amount with no Form 7220, as before", () => {
    const base1d = { ...printShopBuilding, increasedAmountCriteriaMet: false };
    const out = evaluate(factsWith({ [SHOP]: base1d, [PRINT_SHOP_PWA_KEY]: undefined }));
    expect(out.missing("form-7205")).toEqual([]);
    expect(out.value("form-7205", ROW_A_2K)).toBe(ROW_A_BASE);
    expect(out.value("form-7205", LINE_3)).toBe(ROW_A_BASE + ROWS_B_AND_C);
    expect(form7220Need({ key: SHOP!, value: base1d })).toBe("not_needed");
  });
});
