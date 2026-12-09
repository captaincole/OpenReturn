/*
 * Schedule A (Form 8936) on a whole return: who files, one copy per vehicle,
 * every line of each copy, and Form 8936's totals of the copies. The synthetic
 * merana scenario is the base: copy 1 the van, copy 2 the new car, copy 3 the
 * used car.
 */

import { describe, expect, it } from "vitest";
import {
  CLEAN_VEHICLE_KEYS,
  isCleanVehicleFactKey,
  makeCleanVehicleFactKey,
  type CleanVehicleFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { FORM_8936_SCHEDULE_A_BINDINGS } from "../../../../src/federal/8936-schedule-a/bindings.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { birgitteScenario } from "../../../scenarios/synthetic/birgitte/index.js";
import { elayneScenario } from "../../../scenarios/synthetic/elayne/index.js";
import { MERANA_NEW_VEHICLE } from "../../../scenarios/synthetic/merana/facts.js";
import { meranaScenario as base } from "../../../scenarios/synthetic/merana/index.js";

const ID = "form-8936-schedule-a";
const NEW_KEY = makeCleanVehicleFactKey("aurelle-kestra");

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

function evaluate(
  facts: TaxFactRow[] = base.facts,
  decisions: AIDecisionRow[] = base.decisions,
  id = base.userId,
) {
  const result = evaluateScenario({
    filing: { id: `${id}-schedule-a-test`, taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const accessor: Record<string, unknown> = {};
  for (const form of result.forms.values()) {
    for (const field of form.fields)
      if (field.result.ok) accessor[field.fieldId] = field.result.value;
  }
  /* One copy's lines, by short field id: the bindings with that copy index. */
  const copy = (index: number) => {
    const info = { ...result.filingInfo, form8936ScheduleACopyIndex: index };
    const lines: Record<string, unknown> = {};
    for (const [fieldId, binding] of Object.entries(FORM_8936_SCHEDULE_A_BINDINGS)) {
      lines[fieldId] = binding(accessor as never, info as never);
    }
    return lines;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (fieldId: string) => accessor[fieldId];
  const missing = result.forms.get(ID)?.missingInputs ?? [];
  return { result, copy, files, value, missing };
}

/* Every line below the header is blank. */
const blankBelowHeader = (lines: Record<string, unknown>) =>
  Object.entries(lines).every(
    ([fieldId, line]) => fieldId.includes("header") || line === undefined,
  );

const checked = (lines: Record<string, unknown>) =>
  Object.keys(lines)
    .filter((fieldId) => lines[fieldId] === true)
    .sort();

describe("who files Schedule A (Form 8936)", () => {
  it("files with Form 8936, one copy per vehicle placed in service in 2025", () => {
    const { result, files } = evaluate();
    expect(files(ID)).toBe(true);
    const spec = getFormSpec(ID);
    expect(spec.copies?.count(result.filingInfo)).toBe(3);
    expect(spec.copies?.select(result.filingInfo, 2)?.form8936ScheduleACopyIndex).toBe(2);
  });

  it("no vehicle facts: neither Form 8936 nor the schedule files", () => {
    const facts = base.facts.filter((fact) => !isCleanVehicleFactKey(fact.key));
    const { files } = evaluate(facts);
    expect(files(ID)).toBe(false);
    expect(files("form-8936")).toBe(false);
  });

  it("a vehicle placed in service in 2024 files no 2025 schedule", () => {
    const facts = base.facts
      .filter((fact) => !isCleanVehicleFactKey(fact.key) || fact.key === NEW_KEY)
      .map((fact) =>
        fact.key === NEW_KEY
          ? { ...fact, value: { ...MERANA_NEW_VEHICLE, placedInServiceDate: "2024-12-28" } }
          : fact,
      );
    expect(evaluate(facts).files(ID)).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_8936_schedule_a", false),
    ];
    expect(evaluate(base.facts, decisions).files(ID)).toBe(false);
  });

  it("asks what Form 8936 asks: the 2024 AGI and status, and the dependent answer", () => {
    const facts = factsWith({
      [CLEAN_VEHICLE_KEYS.claimableAsDependent]: undefined,
      [CLEAN_VEHICLE_KEYS.priorYearFilingStatus]: undefined,
    });
    const { missing, copy } = evaluate(facts);
    expect(missing).toEqual(
      expect.arrayContaining([
        CLEAN_VEHICLE_KEYS.claimableAsDependent,
        CLEAN_VEHICLE_KEYS.priorYearFilingStatus,
      ]),
    );
    // The used car waits at line 13c; the new car at line 8d.
    expect(copy(2)["1.line.13b_2025_magi_over_limit_yes"]).toBe(true);
    expect(copy(2)["1.line.13c_2024_magi_over_limit_no"]).toBeUndefined();
    expect(copy(1)["0.line.8d_2024_magi_over_limit_no"]).toBeUndefined();
  });
});

describe("each copy's lines (merana)", () => {
  it("copy 1, the van: the engine's evaluated form is the same as the binding table's copy 0", () => {
    const { copy, value } = evaluate();
    for (const [fieldId, line] of Object.entries(copy(0))) {
      const evaluated = value(`${ID}.${fieldId}`);
      expect(evaluated === undefined ? undefined : evaluated, fieldId).toEqual(
        line === undefined ? undefined : line,
      );
    }
  });

  it("copy 1, the van: Part I and Part V", () => {
    const lines = evaluate().copy(0);
    expect(lines).toMatchObject({
      "0.header.taxpayer_name": "Merana Talvesh",
      "0.line.1a_vehicle_year": "2025",
      "0.line.1b_vehicle_make": "Corvane",
      "0.line.1c_vehicle_model": "Haul E2",
      "0.line.2_vehicle_identification_number": "1CVHE2EV6SA089361",
      "0.line.3_date_placed_in_service": "10/20/2025",
      "2.line.18e_gross_vehicle_weight_rating": 9350,
      "2.line.19_commercial_vehicle_cost_basis": 61800,
      "2.line.20_section_179_expense_deduction": 10000,
      "2.line.21_basis_less_section_179": 51800,
      "2.line.22_basis_times_credit_rate": 15540,
      "2.line.23_incremental_cost_vehicle": 7500,
      "2.line.24_smaller_line_22_23": 7500,
      "2.line.25_commercial_maximum_credit": 7500,
      "2.line.26_commercial_clean_vehicle_credit": 7500,
    });
    expect(checked(lines)).toEqual([
      "0.line.4a_transferred_credit_to_dealer_no",
      "0.line.5_new_clean_vehicle_no",
      "0.line.6_previously_owned_vehicle_no",
      "0.line.7_qualified_commercial_vehicle_yes",
      "2.line.18b_subject_to_depreciation_yes",
      "2.line.18c_acquired_for_use_yes",
      "2.line.18d_powered_by_gas_diesel_no",
    ]);
    expect(lines["2.line.18a_commercial_registration_number"]).toBeUndefined();
    expect(lines["1.line.9_tentative_credit_amount"]).toBeUndefined();
  });

  it("copy 2, the new car: 8c Yes, 8d No, lines 9–12", () => {
    const lines = evaluate().copy(1);
    expect(lines).toMatchObject({
      "0.line.1b_vehicle_make": "Aurelle",
      "0.line.3_date_placed_in_service": "04/12/2025",
      "1.line.9_tentative_credit_amount": 7500,
      "1.line.10_business_investment_use_percentage": "40",
      "1.line.11_business_use_credit_amount": 3000,
      "1.line.12_personal_use_credit_amount": 4500,
    });
    expect(checked(lines)).toEqual([
      "0.line.4a_transferred_credit_to_dealer_no",
      "0.line.5_new_clean_vehicle_yes",
      "0.line.8a_resold_within_30_days_no",
      "0.line.8b_individual_income_tax_return_yes",
      "0.line.8c_2025_magi_over_limit_yes",
      "0.line.8d_2024_magi_over_limit_no",
      "1.line.8e_acquired_for_use_not_resale_yes",
    ]);
    expect(lines["1.line.14_vehicle_sales_price"]).toBeUndefined();
  });

  it("copy 3, the used car: lines 13a–13g, 14, 15, 17", () => {
    const lines = evaluate().copy(2);
    expect(lines).toMatchObject({
      "0.line.1a_vehicle_year": "2021",
      "1.line.14_vehicle_sales_price": 12350,
      "1.line.15_sales_price_times_30_percent": 3705,
      "1.line.17_previously_owned_credit_amount": 3705,
    });
    expect(checked(lines)).toEqual([
      "0.line.4a_transferred_credit_to_dealer_no",
      "0.line.5_new_clean_vehicle_no",
      "0.line.6_previously_owned_vehicle_yes",
      "1.line.13a_resold_within_30_days_no",
      "1.line.13b_2025_magi_over_limit_yes",
      "1.line.13c_2024_magi_over_limit_no",
      "1.line.13d_prior_used_credit_3_years_no",
      "1.line.13e_sales_price_over_25000_no",
      "1.line.13f_acquired_for_use_not_resale_yes",
      "1.line.13g_claimed_as_dependent_no",
    ]);
  });

  it("a copy with no vehicle is blank", () => {
    expect(blankBelowHeader(evaluate().copy(3))).toBe(true);
  });
});

describe("Form 8936 totals the copies", () => {
  it("line 6, 9, 14 and 19 are the copies' lines 11, 12, 17 and 26", () => {
    const { copy, value } = evaluate();
    const copies = [0, 1, 2].map(copy);
    const total = (fieldId: string) =>
      copies.reduce((sum, lines) => sum + ((lines[fieldId] as number | undefined) ?? 0), 0);
    expect(value("form-8936.0.line.6_business_use_credit_schedule_a")).toBe(
      total("1.line.11_business_use_credit_amount"),
    );
    expect(value("form-8936.0.line.9_personal_use_credit_schedule_a")).toBe(
      total("1.line.12_personal_use_credit_amount"),
    );
    expect(value("form-8936.0.line.14_previously_owned_credit_schedule_a")).toBe(
      total("1.line.17_previously_owned_credit_amount"),
    );
    expect(value("form-8936.0.line.19_commercial_vehicle_credit_schedule_a")).toBe(
      total("2.line.26_commercial_clean_vehicle_credit"),
    );
  });
});

describe("transfers, repayments and gaps", () => {
  it("birgitte: each copy shows line 4a Yes with the amount and line 4b checked", () => {
    const { copy, files } = evaluate(
      birgitteScenario.facts,
      birgitteScenario.decisions,
      "birgitte",
    );
    expect(files(ID)).toBe(true);
    const [first, second] = [copy(0), copy(1)];
    expect(first).toMatchObject({
      "0.line.4a_transferred_credit_to_dealer_yes": true,
      "0.line.4a_transferred_amount_seller_report": 7500,
      "0.line.4b_directed_by_line_8_or_13": true,
      "0.line.8c_2025_magi_over_limit_yes": true,
      "0.line.8d_2024_magi_over_limit_yes": true,
    });
    expect(first["1.line.8e_acquired_for_use_not_resale_yes"]).toBeUndefined();
    expect(second).toMatchObject({
      "0.line.4a_transferred_amount_seller_report": 4000,
      "0.line.4b_directed_by_line_8_or_13": true,
      "1.line.13c_2024_magi_over_limit_yes": true,
    });
    expect(second["1.line.14_vehicle_sales_price"]).toBeUndefined();
  });

  it("elayne: copy 2, the used car on a joint return, stops at the $4,000 of line 16", () => {
    const { copy } = evaluate(elayneScenario.facts, elayneScenario.decisions, "elayne");
    const used = copy(1);
    expect(used).toMatchObject({
      "0.line.3_date_placed_in_service": "06/21/2025",
      "1.line.14_vehicle_sales_price": 14600,
      "1.line.15_sales_price_times_30_percent": 4380,
      "1.line.17_previously_owned_credit_amount": 4000,
    });
    expect(checked(used)).toEqual([
      "0.line.4a_transferred_credit_to_dealer_no",
      "0.line.5_new_clean_vehicle_no",
      "0.line.6_previously_owned_vehicle_yes",
      "1.line.13a_resold_within_30_days_no",
      "1.line.13b_2025_magi_over_limit_yes",
      "1.line.13c_2024_magi_over_limit_no",
      "1.line.13d_prior_used_credit_3_years_no",
      "1.line.13e_sales_price_over_25000_no",
      "1.line.13f_acquired_for_use_not_resale_yes",
      "1.line.13g_claimed_as_dependent_no",
    ]);
  });

  it("a transferred credit for a vehicle acquired after September 30: line 4b is a gap, Part II blank", () => {
    const late: CleanVehicleFactValue = {
      ...MERANA_NEW_VEHICLE,
      acquiredDate: "2025-10-03",
      placedInServiceDate: "2025-10-03",
      creditTransferredToDealer: 7500,
    };
    const lines = evaluate(factsWith({ [NEW_KEY]: late })).copy(1);
    expect(lines["0.line.7_qualified_commercial_vehicle_no"]).toBe(true);
    expect(lines["0.line.4b_directed_by_line_8_or_13"]).toMatchObject({ unsupported: true });
    expect(lines["0.line.8a_resold_within_30_days_no"]).toBeUndefined();
  });

  it("a missing answer inside a part makes the rest of that part a gap", () => {
    const vehicle = { ...MERANA_NEW_VEHICLE, tentativeCredit: undefined };
    const lines = evaluate(factsWith({ [NEW_KEY]: vehicle })).copy(1);
    expect(lines["1.line.8e_acquired_for_use_not_resale_yes"]).toBe(true);
    expect(lines["1.line.9_tentative_credit_amount"]).toMatchObject({ unsupported: true });
    expect(lines["1.line.14_vehicle_sales_price"]).toBeUndefined();
  });

  it("Form 2555 files: a vehicle that needs Form 8936 line 2 is a gap from line 8c", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_2555", true)];
    const lines = evaluate(base.facts, decisions).copy(1);
    expect(lines["0.line.8b_individual_income_tax_return_yes"]).toBe(true);
    expect(lines["0.line.8c_2025_magi_over_limit_yes"]).toMatchObject({ unsupported: true });
  });

  it("8936-schedule-a-F4: blank VIN prints undefined on line 2 and yields no credit", () => {
    const lines = evaluate(factsWith({ [NEW_KEY]: { ...MERANA_NEW_VEHICLE, vin: "   " } })).copy(1);
    expect(lines["0.line.2_vehicle_identification_number"]).toBeUndefined();
    expect(lines["1.line.9_tentative_credit_amount"]).toBeUndefined();
    expect(lines["1.line.12_personal_use_credit_amount"]).toBeUndefined();
  });

  it("8936-schedule-a-F5: duplicate VIN makes both copies unsupported", () => {
    const dup = row("other", makeCleanVehicleFactKey("dup-van"), {
      ...MERANA_NEW_VEHICLE,
      vin: MERANA_NEW_VEHICLE.vin.toLowerCase(),
      kind: "commercial",
      depreciable: true,
      poweredByGasOrDiesel: false,
      grossVehicleWeightRating: 8000,
      basis: 50000,
      incrementalCost: 7500,
    });
    const run = evaluate(factsWith({}, [dup]));
    expect(run.copy(1)["1.line.9_tentative_credit_amount"]).toMatchObject({ unsupported: true });
    expect(run.copy(3)["2.line.26_commercial_clean_vehicle_credit"]).toMatchObject({
      unsupported: true,
    });
  });
});

describe("no facts, nothing changes", () => {
  it("a return with no vehicle evaluates Schedule A as not filed and leaves every line blank", () => {
    const facts = base.facts.filter(
      (fact) => !isCleanVehicleFactKey(fact.key) && !fact.key.startsWith("clean_vehicle_credit."),
    );
    const { result, copy } = evaluate(facts);
    expect(result.forms.get(ID)?.mustFile).toMatchObject({ ok: true, value: false });
    expect(blankBelowHeader(copy(0))).toBe(true);
  });

  it("a vehicle placed in service in 2023 adds no copy and changes no total", () => {
    const extra = row("other", makeCleanVehicleFactKey("spare"), {
      ...MERANA_NEW_VEHICLE,
      placedInServiceDate: "2023-06-01",
    });
    const { result, value, copy } = evaluate(factsWith({}, [extra]));
    expect(getFormSpec(ID).copies?.count(result.filingInfo)).toBe(3);
    expect(copy(3)["0.line.1a_vehicle_year"]).toBeUndefined();
    expect(value("form-8936.0.line.9_personal_use_credit_schedule_a")).toBe(4500);
  });
});
