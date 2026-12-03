/*
 * Who files Form 172, and the wages bound, with the deductions the
 * instructions name as NOL sources beyond Schedules C, E and F and the K-1s
 * (172-F1): "To have an NOL, your loss must generally be caused by deductions
 * from your: Trade or business, Work as an employee ..., Casualty and theft
 * losses ..., Moving expenses ..., or Rental property"
 * (irs-172-inst-2025::sec::general-instructions::b01). Wren (two salaries, no
 * loss), keille (a Form 4835 farm rental) and galina (a farm NOL) are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  isFarmRentalFactKey,
  makeArmedForcesMoveFactKey,
  makeW2FactKey,
  statutoryBusinessKey,
  type ArmedForcesMoveFactValue,
  type BusinessFactValue,
  type FarmRentalFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { wagesOf } from "../../../../src/federal/172/nolSources.js";
import { nolRuledOut } from "../../../../src/federal/172/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { galinaScenario as galina } from "../../../scenarios/synthetic/galina/index.js";
import { keilleScenario as keille } from "../../../scenarios/synthetic/keille/index.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";
import type { Scenario } from "../../../types.js";

function evaluate(base: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-172-who-files", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-172");
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { files: form?.mustFile.ok === true && form.mustFile.value === true, value };
}

const inputsOf = (base: Scenario, facts: TaxFactRow[]) =>
  makeResolverInputs({
    facts: facts.map((fact) => ({ key: fact.key, value: fact.value, category: fact.category })),
    decisions: base.decisions.map((row) => ({
      decisionKey: row.decisionKey,
      decision: row.decision,
    })),
  });

const row = (base: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

describe("Form 172 files for an Armed Forces move (Form 3903)", () => {
  /* $60,000 of household goods: Schedule 1 line 14 takes $60,000 off $47,500 of wages. */
  const move: ArmedForcesMoveFactValue = {
    description: "Permanent change of station",
    certifiesRequirements: true,
    governmentReimbursements: 0,
    householdGoods: 60000,
    travel: {},
  };

  it("without the move, wren files no Form 172", () => {
    expect(evaluate(wren, wren.facts).files).toBe(false);
  });

  it("files, and line 24 shows the NOL the business deduction makes", () => {
    const facts = [...wren.facts, row(wren, "other", makeArmedForcesMoveFactKey("pcs"), move)];
    const run = evaluate(wren, facts);
    expect(run.value("schedule-1", "1.line.14")).toBe(60000);
    expect(run.files).toBe(true);
    // A business deduction: line 6 holds only the standard deduction, so the $12,500 of it beyond the wages stays an NOL.
    expect(run.value("form-172", "0.part1.6_nonbusiness_deductions")).toBe(31500);
    const line24 = run.value("form-172", "0.part1.24_net_operating_loss");
    expect(typeof line24 === "number" && line24 < 0).toBe(true);
  });
});

describe("Form 172 files only when its lines show an NOL", () => {
  /*
   * The same $60,000 move, with $60,000 more of wages: AGI is $47,500 and line 1
   * is $16,000, so there is no NOL and nothing carried: the form stays off.
   */
  const moreWages: TaxFactRow = {
    ...wren.facts.find((fact) => fact.category === "wages")!,
    id: "f-second-job",
    key: makeW2FactKey("second-job"),
    value: {
      ...(wren.facts.find((fact) => fact.category === "wages")!.value as W2FactValue),
      employerName: "Second Job LLC",
      box1: 60000,
    },
  };

  it("a $60,000 loss source with enough other income attaches no Form 172", () => {
    const facts = [
      ...wren.facts,
      row(wren, "other", makeArmedForcesMoveFactKey("pcs"), {
        description: "Permanent change of station",
        certifiesRequirements: true,
        governmentReimbursements: 0,
        householdGoods: 60000,
        travel: {},
      }),
      moreWages,
    ];
    const run = evaluate(wren, facts);
    expect(run.value("schedule-1", "1.line.14")).toBe(60000);
    expect(run.files).toBe(false);
  });

  it("keille's $11,000 Form 4835 farm rental loss leaves line 1 at $85,250: no Form 172", () => {
    const run = evaluate(keille, keille.facts);
    expect(run.value("schedule-e", "1.line.40_net_farm_rental_income")).toBe(-11000);
    expect(run.files).toBe(false);
  });

  it("files no Form 172 when the farm rental makes no loss", () => {
    const facts = keille.facts.map((fact) =>
      isFarmRentalFactKey(fact.key)
        ? { ...fact, value: { ...(fact.value as FarmRentalFactValue), expenses: {} } }
        : fact,
    );
    expect(evaluate(keille, facts).files).toBe(false);
  });
});

describe("the wages bound leaves out a statutory employee's W-2", () => {
  /* A $200,000 statutory W-2 with $250,000 of travel: a $50,000 Schedule C loss, not wages. */
  const w2Key = makeW2FactKey("insurance-agency");
  const elevator = galina.facts.find((fact) => fact.category === "wages")!;
  const statutoryW2: W2FactValue = {
    ...(elevator.value as W2FactValue),
    employerName: "Prairie Life Agency",
    box1: 200000,
    box13: { statutoryEmployee: true },
  };
  const business: BusinessFactValue = {
    owner: "taxpayer",
    activity: "Life insurance agent",
    code: "524210",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
    statutoryEmployeeW2: w2Key,
    grossReceipts: 0,
    expenses: { travel: 250000 },
  };
  const facts = [
    ...galina.facts,
    { ...elevator, id: "f-statutory", key: w2Key, value: statutoryW2 },
    row(galina, "self_employment", statutoryBusinessKey(w2Key), business),
  ];

  it("counts $20,000 of wages, not the $200,000 of Schedule C income", () => {
    expect(wagesOf(inputsOf(galina, facts))).toBe(20000);
    expect(nolRuledOut(inputsOf(galina, facts))).toBe(false);
  });
});
