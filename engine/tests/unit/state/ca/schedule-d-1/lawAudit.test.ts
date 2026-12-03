/*
 * Schedule D-1 law-audit findings (docs/law-audit/fixes/schedule-d-1.md): each
 * finding's example on a made-up taxpayer's return. tylin (a Schedule C
 * business), olver (a real estate professional's rentals, FTB 3801 files and
 * Form 8582 does not) and kiruna (rentals with FTB 3801 and Form 8582).
 */

import { describe, expect, it } from "vitest";
import {
  SECTION_1231_KEYS,
  makeBusinessPropertySaleFactKey,
  makeSection179RecaptureFactKey,
  type BusinessPropertySaleFactValue,
  type Section179RecaptureFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionsWithPreparerStyle } from "../../../../helpers/preparer.js";
import { kirunaScenario } from "../../../../scenarios/synthetic/kiruna/index.js";
import { olverScenario } from "../../../../scenarios/synthetic/olver/index.js";
import { tylinScenario } from "../../../../scenarios/synthetic/tylin/index.js";

type Scenario = typeof tylinScenario;

function evaluate(scenario: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: scenario.name, taxYear: scenario.taxYear },
    facts,
    decisions: decisionsWithPreparerStyle(scenario),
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
  return { files, field, value, pending: pendingInputs(result) };
}

const D1 = "schedule-d-1";
const LINE_4_B = "0.line.b4_subtractions";
const LINE_3_B = "0.line.b3_subtractions";

const CALIFORNIA_FIELDS = [
  "californiaCostOrOtherBasis",
  "californiaDepreciationAllowed",
  "californiaAdditionalDepreciationAfter1976",
  "californiaAdditionalDepreciation1971To1976",
  "californiaSection1254Costs",
  "californiaPriorDeductions",
  "californiaRecomputedDepreciation",
];

const isForm4797Fact = (fact: TaxFactRow) =>
  fact.key.startsWith("business_property_sale.") || fact.key.startsWith("section_179_recapture.");

/* tylin's facts with every California amount and her Part IV recapture taken out: California equals federal. */
const tylinSameAsFederal = () =>
  tylinScenario.facts
    .filter((fact) => fact.key !== SECTION_1231_KEYS.californiaNonrecapturedLosses)
    .filter((fact) => !fact.key.startsWith("section_179_recapture."))
    .map((fact) => {
      if (!isForm4797Fact(fact) || typeof fact.value !== "object") return fact;
      const value = { ...(fact.value as Record<string, unknown>) };
      for (const field of CALIFORNIA_FIELDS) delete value[field];
      return { ...fact, value };
    });

/* One more sale fact, made from a scenario's fact row. */
const saleFact = (facts: TaxFactRow[], slug: string, value: BusinessPropertySaleFactValue) => ({
  ...facts[0],
  id: `f-${slug}`,
  key: makeBusinessPropertySaleFactKey(slug),
  category: "other",
  value,
});

describe("schedule-d-1-F2: section 1250 property acquired before 1977 with no California amounts", () => {
  // A residential rental building from 1974: $10,000 of federal additional depreciation after 1975.
  const building: BusinessPropertySaleFactValue = {
    description: "1974 apartment building",
    kind: "section_1250",
    dateAcquired: "1974-04-01",
    dateSold: "2025-04-01",
    grossSalesPrice: 150000,
    costOrOtherBasis: 200000,
    depreciationAllowed: 100000,
    additionalDepreciationAfter1975: 10000,
    residentialRental: true,
    businessId: "marrowgate-landscape",
  };
  const facts = tylinSameAsFederal();
  const run = evaluate(tylinScenario, [...facts, saleFact(facts, "apartments", building)]);

  it("Schedule D-1 files and asks for the sale's California amounts", () => {
    expect(run.files(D1)).toBe(true);
    expect(run.pending.pendingFacts).toContain(makeBusinessPropertySaleFactKey("apartments"));
  });

  it("Schedule CA line 4 column B is a gap, not a $0 adjustment", () => {
    expect(run.field("schedule-ca", LINE_4_B)).toMatchObject({ ok: false, unsupported: true });
  });
});

describe("schedule-d-1-F4: an asset of a passive activity while FTB 3801 files", () => {
  it("a real estate professional's rental asset sold at a $5,000 loss, same basis: Schedule D-1 files with a gap", () => {
    const facts = olverScenario.facts;
    const stove: BusinessPropertySaleFactValue = {
      description: "Shop HVAC unit",
      kind: "section_1245",
      dateAcquired: "2019-05-01",
      dateSold: "2025-05-01",
      grossSalesPrice: 1000,
      costOrOtherBasis: 12000,
      depreciationAllowed: 6000,
      rentalId: "foothill-shop",
    };
    const run = evaluate(olverScenario, [...facts, saleFact(facts, "hvac", stove)]);
    expect(run.files("form-3801")).toBe(true);
    expect(run.files("form-8582")).not.toBe(true);
    expect(run.files(D1)).toBe(true);
    expect(run.field("schedule-ca", LINE_4_B)).toMatchObject({ ok: false, unsupported: true });
  });

  it("a passive rental's equipment sold at a $10,000 gain: FTB 3801 does not take it, so a gap", () => {
    const facts = kirunaScenario.facts;
    const rentalId = (
      facts.find((fact) => fact.key.startsWith("rental.property."))!.key.split(".")[2] ?? ""
    ).toString();
    const washer: BusinessPropertySaleFactValue = {
      description: "Laundry equipment",
      kind: "section_1245",
      dateAcquired: "2018-05-01",
      dateSold: "2025-05-01",
      grossSalesPrice: 10000,
      costOrOtherBasis: 8000,
      depreciationAllowed: 8000,
      rentalId,
    };
    const run = evaluate(kirunaScenario, [...facts, saleFact(facts, "washer", washer)]);
    expect(run.files("form-3801")).toBe(true);
    expect(run.files(D1)).toBe(true);
    const line = run.field("schedule-ca", LINE_4_B);
    expect(line).toMatchObject({ ok: false, unsupported: true });
    expect((line as { reason: string }).reason).toContain("FTB 3801");
  });
});

describe("schedule-d-1-F16: a federal section 179 deduction above California's $25,000 limit", () => {
  // $50,000 expensed in 2023 on a 5-year machine; $35,600 recomputed: $14,400 of federal line 35.
  const machine: Section179RecaptureFactValue = {
    description: "Machine",
    column: "section_179",
    priorDeductions: 50000,
    recomputedDepreciation: 35600,
    businessId: "marrowgate-landscape",
  };
  const facts = tylinSameAsFederal();
  const recapture = {
    ...facts[0],
    id: "f-machine",
    key: makeSection179RecaptureFactKey("machine"),
    category: "other",
    value: machine,
  };
  const run = evaluate(tylinScenario, [...facts, recapture]);

  it("Schedule D-1 files and asks for the California section 179 expense", () => {
    expect(run.files(D1)).toBe(true);
    expect(run.pending.pendingFacts).toContain(makeSection179RecaptureFactKey("machine"));
    expect(run.field(D1, "1.line.36_expense_or_recovery_deductions_col_a")).toMatchObject({
      unsupported: true,
    });
  });

  it("Schedule CA line 3 column B is a gap, not a $0 adjustment", () => {
    expect(run.field("schedule-ca", LINE_3_B)).toMatchObject({ ok: false, unsupported: true });
  });

  it("with the California amounts stated, line 38 and the $7,200 subtraction figure", () => {
    const stated = {
      ...recapture,
      value: {
        ...machine,
        californiaPriorDeductions: 25000,
        californiaRecomputedDepreciation: 17800,
      },
    };
    const figured = evaluate(tylinScenario, [...facts, stated]);
    expect(figured.value(D1, "1.line.38_recapture_amount_col_a")).toBe(7200);
    expect(figured.value("schedule-ca", LINE_3_B)).toBe(7200);
  });
});
