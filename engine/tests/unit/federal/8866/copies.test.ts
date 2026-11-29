/*
 * More prior years than columns: "If there are more than 2 prior tax years,
 * attach additional Forms 8866 as needed. On the additional Forms 8866, enter
 * your name, identifying number, and tax year. Complete lines 1 through 8 (as
 * applicable), but do not enter totals in column (c). Enter totals only in
 * column (c) of the first Form 8866" (irs-8866-inst-2025::sec::identifying-number::b01).
 * The isam scenario has three prior years; its golden checks the first copy
 * only, and this file checks the second.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView, type DerivationContext } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { isamScenario } from "../../../scenarios/synthetic/isam/index.js";

const spec = getFormSpec("form-8866");
let catalog: Catalog;
let ctx: DerivationContext;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
  const { facts, decisions } = isamScenario;
  ctx = {
    taxYear: isamScenario.taxYear,
    facts: makeFactsView(facts),
    decisions: makeDecisionsView(decisions),
    filingInfo: resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    }),
  };
});

function copyValues(index: number): Map<string, unknown> {
  const form = evaluateForm(
    spec.formId,
    { ...ctx, filingInfo: spec.copies?.select(ctx.filingInfo, index) },
    catalog,
  );
  return new Map(
    form.fields.map((field) => [field.fieldId, field.result.ok ? field.result.value : undefined]),
  );
}

const field = (id: string) => `form-8866.${id}`;

describe("Form 8866 with three prior years (isam)", () => {
  it("needs two forms", () => {
    expect(spec.copies?.count(ctx.filingInfo)).toBe(2);
  });

  it("the first form prints 2022 and 2023, and totals all three years", () => {
    const first = copyValues(0);
    expect(first.get(field("0.header.prior_year_col_a_ended_year"))).toBe(2022);
    expect(first.get(field("0.header.prior_year_col_b_ended_year"))).toBe(2023);
    expect(first.get(field("0.line.2_income_forecast_adjustment_col_c"))).toBe(
      30_000 - 20_000 + 12_000,
    );
    // 1,800.66 (2022) + 208.80 (2024), the cents kept, rounded once.
    expect(first.get(field("0.line.7_interest_due_col_c"))).toBe(2_009);
    expect(first.get(field("0.line.8_interest_refunded_col_c"))).toBe(776);
    expect(first.get(field("0.line.10_net_interest_owed"))).toBe(1_233);
  });

  it("the second form prints 2024 in column (a), nothing in (b), and no totals or net line", () => {
    const second = copyValues(1);
    expect(second.get(field("0.header.prior_year_col_a_ended_year"))).toBe(2024);
    expect(second.get(field("0.line.6_increase_or_decrease_in_tax_col_a"))).toBe(2_880);
    expect(second.get(field("0.line.7_interest_due_col_a"))).toBe(209);
    expect(second.get(field("0.header.prior_year_col_b_ended_year"))).toBeUndefined();
    expect(second.get(field("0.line.7_interest_due_col_c"))).toBeUndefined();
    expect(second.get(field("0.line.2_income_forecast_adjustment_col_c"))).toBeUndefined();
    expect(second.get(field("0.line.10_net_interest_owed"))).toBeUndefined();
    expect(second.get(field("0.line.1_taxable_income_prior_years_col_recomputation_year"))).toBe(
      undefined,
    );
  });

  it("the second form names the filer and the tax year, and checks no box", () => {
    const second = copyValues(1);
    expect(second.get(field("0.header.name"))).toBe("Isam Varrowind");
    expect(second.get(field("0.header.identifying_number"))).toBe("400008866");
    expect(second.get(field("0.header.recomputation_year_ending"))).toBe("12/31/2025");
    expect(second.get(field("0.header.taxpayer_type_individual"))).toBeUndefined();
  });
});
