/*
 * The law audit's FTB 3804-CR findings (docs/law-audit/forms/3804-cr.md): a
 * 2024 carryover from a disregarded SMLLC (F1), and the header's names on a
 * joint California return of partners (F3). The synthetic domon scenario is
 * the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_PTE_CREDIT_CARRYOVER_KEY,
  CA_PTE_CREDIT_CARRYOVER_SMLLC_KEY,
  isCaPteElectiveCreditFactKey,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { header } from "../../../../../src/state/ca/3804-cr/bindings.js";
import type { Form3804CRFilingInfo } from "../../../../../src/state/ca/3804-cr/filingInfo.js";
import { domonScenario as base } from "../../../../scenarios/synthetic/domon/index.js";

const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
const PTE_KEYS = [CA_PTE_CREDIT_CARRYOVER_KEY, CA_PTE_CREDIT_CARRYOVER_SMLLC_KEY, LLC_KEY];

/*
 * domon with no 2025 rows: a $10,000 carryover, the SMLLC answer (undefined:
 * not stated), and the tax on each LLC's income (none: not stated).
 */
function carryoverOnly(throughSmllc: boolean | undefined, llcTaxes: number[] = []): TaxFactRow[] {
  const kept = base.facts.filter(
    (fact) => !isCaPteElectiveCreditFactKey(fact.key) && !PTE_KEYS.includes(fact.key),
  );
  const row = (key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category: "other",
    key,
    value,
  });
  return [
    ...kept,
    row(CA_PTE_CREDIT_CARRYOVER_KEY, 10_000),
    ...(throughSmllc === undefined ? [] : [row(CA_PTE_CREDIT_CARRYOVER_SMLLC_KEY, throughSmllc)]),
    ...(llcTaxes.length === 0
      ? []
      : [
          row(
            LLC_KEY,
            llcTaxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
          ),
        ]),
  ];
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3804-cr-law-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  return { field, missing: result.forms.get("form-3804-cr")?.missingInputs ?? [] };
}

const LINE_4 = "0.part2.4_credit_claimed_current_year";
const LINE_5 = "0.part2.5_credit_carryover_future_years";

describe("3804-cr-F1: a carryover through a disregarded SMLLC (R&TC 17039(g)(2))", () => {
  it("asks where the carryover came from, and line 4 waits", () => {
    const run = evaluate(carryoverOnly(undefined));
    expect(run.missing).toEqual([CA_PTE_CREDIT_CARRYOVER_SMLLC_KEY]);
    expect(run.field("form-3804-cr", LINE_4)?.ok).toBe(false);
    expect(run.field("form-3804-cr", LINE_4)).not.toMatchObject({ unsupported: true });
  });

  it("a carryover through a disregarded SMLLC waits for the tax on the LLC's income", () => {
    const run = evaluate(carryoverOnly(true));
    expect(run.missing).toEqual([LLC_KEY]);
    expect(run.field("form-3804-cr", LINE_4)?.ok).toBe(false);
    expect(run.field("form-3804-cr", LINE_4)).not.toMatchObject({ unsupported: true });
  });

  it("takes only the tax on the LLC's income when it is below the carryover; line 5 carries the rest", () => {
    const run = evaluate(carryoverOnly(true, [4_000]));
    expect(run.missing).toEqual([]);
    expect(run.field("form-3804-cr", LINE_4)).toMatchObject({ ok: true, value: 4_000 });
    expect(run.field("form-3804-cr", LINE_5)).toMatchObject({ ok: true, value: 6_000 });
  });

  it("takes the whole carryover when the tax on the LLC's income is above it", () => {
    const run = evaluate(carryoverOnly(true, [20_000]));
    expect(run.field("form-3804-cr", LINE_4)).toMatchObject({ ok: true, value: 10_000 });
    expect(run.field("form-3804-cr", LINE_5)).toMatchObject({ ok: true, value: 0 });
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = evaluate(carryoverOnly(true, [4_000, 1_000]));
    expect(run.field("form-3804-cr", LINE_4)).toMatchObject({ unsupported: true });
  });

  it("a carryover held directly is taken as before", () => {
    const run = evaluate(carryoverOnly(false));
    expect(run.missing).toEqual([]);
    expect(run.field("form-3804-cr", LINE_4)).toMatchObject({ ok: true, value: 10_000 });
  });
});

describe("3804-cr-F3: the header names both partners on a joint California return", () => {
  it("uses the California filing status", () => {
    const info = {
      filingStatus: "single",
      californiaFilingStatus: "married_filing_jointly",
      taxpayerFirstName: "Ana",
      taxpayerLastName: "Doe",
      spouseFirstName: "Rae",
      spouseLastName: "Lin",
    } as unknown as Form3804CRFilingInfo;
    const name = header["0.header.name_on_return"]!;
    expect(name({} as Parameters<typeof name>[0], info)).toBe("Ana Doe & Rae Lin");
  });
});
