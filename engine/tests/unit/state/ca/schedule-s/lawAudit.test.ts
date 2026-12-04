/*
 * Schedule S law audit findings (docs/law-audit/fixes/schedule-s.md) on whole
 * returns. The synthetic elyas scenario (single, $95,000 of California AGI,
 * $1,500 of Massachusetts tax on $30,000 of Boston wages) is the base. Block
 * ids are in ca-540-sched-s-inst-2025::sec:: unless named.
 */

import { describe, expect, it } from "vitest";
import {
  isOtherStateTaxFactKey,
  makeOtherStateTaxFactKey,
  type OtherStateTaxFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";

const isOtherState = (fact: TaxFactRow) => isOtherStateTaxFactKey(fact.key);
const template = elyas.facts.find(isOtherState)!;
const massachusetts = template.value as OtherStateTaxFactValue;

const otherState = (slug: string, value: Partial<OtherStateTaxFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeOtherStateTaxFactKey(slug),
  value: { ...massachusetts, ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: elyas.userId,
    taxYear: elyas.taxYear,
    key,
    decision: value,
    rationale: "t",
  });

function evaluate(stateFacts: TaxFactRow[], extra: AIDecisionRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "schedule-s-law-audit", taxYear: elyas.taxYear },
    facts: [...elyas.facts.filter((fact) => !isOtherState(fact)), ...stateFacts],
    decisions: [
      ...elyas.decisions.filter(
        (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
      ),
      ...extra,
    ],
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const asked = () => result.forms.get("schedule-s")?.missingInputs ?? [];
  return { files, value, asked, line: (id: string) => value("schedule-s", id) };
}

describe("schedule-s-F1: separate California returns and a joint return in the other state", () => {
  /*
   * "When a joint tax return is filed in the other state and separate
   * California tax returns are filed, the credit is allowed in proportion to
   * the income reported on each California tax return"
   * (b-application-of-the-credit::b01). Elyas files separately in California,
   * jointly in Massachusetts with $6,000 of tax; his California AGI is
   * $95,000 and his spouse's separate return reports $63,333, so his share is
   * 60%.
   */
  const separate = [decision("decisions.scope.filing_status", "married_filing_separately")];
  const KEY = makeOtherStateTaxFactKey("ma-joint");

  it("takes 60% of the $6,000 on line 7: $3,600, not $6,000", () => {
    const fact = otherState("ma-joint", {
      taxPaid: 6000,
      jointOtherStateReturn: true,
      spouseCaliforniaIncome: 63333,
    });
    const run = evaluate([fact], separate);
    expect(run.value("form-540", "line.17_ca_agi")).toBe(95000);
    expect(run.line("0.line.7_tax_paid_to_other_state")).toBe(3600);
    expect(run.line("0.line.11_other_state_tax_on_double_taxed_income")).toBe(3600);
  });

  it("asks whether the other state's return is joint, and then the spouse's income", () => {
    const unasked = evaluate([otherState("ma-joint", { taxPaid: 6000 })], separate);
    expect(unasked.asked()).toContain(KEY);
    expect(unasked.line("0.line.7_tax_paid_to_other_state")).toBeUndefined();
    const joint = evaluate(
      [otherState("ma-joint", { taxPaid: 6000, jointOtherStateReturn: true })],
      separate,
    );
    expect(joint.asked()).toContain(KEY);
    expect(joint.line("0.line.12_other_state_tax_credit")).toBeUndefined();
  });

  it("keeps the whole tax with a separate return in the other state too", () => {
    const fact = otherState("ma-joint", { taxPaid: 6000, jointOtherStateReturn: false });
    const run = evaluate([fact], separate);
    expect(run.asked()).not.toContain(KEY);
    expect(run.line("0.line.7_tax_paid_to_other_state")).toBe(6000);
  });

  it("asks nothing new on a single return", () => {
    const run = evaluate([otherState("ma", {})]);
    expect(run.asked()).toEqual([]);
    expect(run.line("0.line.7_tax_paid_to_other_state")).toBe(1500);
  });
});

describe("schedule-s-F2: the District of Columbia, New Hampshire and Tennessee (c-california-residents::b01)", () => {
  // $3,000 of tax on $30,000 of double-taxed income, the items as Elyas's.
  const tax = (state: string, value: Partial<OtherStateTaxFactValue>) =>
    otherState(state.toLowerCase(), { state, taxPaid: 3000, ...value });

  it("asks which tax was paid, and waits", () => {
    const run = evaluate([tax("DC", {})]);
    expect(run.files("schedule-s")).toBe(true);
    expect(run.asked()).toContain(makeOtherStateTaxFactKey("dc"));
    expect(run.line("0.line.12_other_state_tax_credit")).toBeUndefined();
  });

  it("allows no credit for DC income tax unless the taxpayer is a dual resident", () => {
    expect(evaluate([tax("DC", { taxKind: "income" })]).files("schedule-s")).toBe(false);
    const dual = evaluate([tax("DC", { taxKind: "income", dualResident: true })]);
    expect(dual.files("schedule-s")).toBe(true);
    expect(dual.line("0.line.7_tax_paid_to_other_state")).toBe(3000);
  });

  it("allows DC's unincorporated business tax, NH's business profits tax and TN's excise tax only", () => {
    const allowed = (state: string, taxKind: OtherStateTaxFactValue["taxKind"]) =>
      evaluate([tax(state, { taxKind })]).files("schedule-s");
    expect(allowed("DC", "unincorporated_business")).toBe(true);
    expect(allowed("NH", "business_profits")).toBe(true);
    expect(allowed("NH", "other")).toBe(false);
    expect(allowed("TN", "excise")).toBe(true);
    expect(allowed("TN", "other")).toBe(false);
  });

  it("asks nothing of a state with no condition", () => {
    expect(evaluate([tax("NY", {})]).asked()).toEqual([]);
  });
});
