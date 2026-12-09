/*
 * Form 8932 on a whole return: who files, the lines, the wage reductions on
 * Schedule C line 26 and Schedule F line 22, the Form 3800 line 1w sources,
 * the stated credit it replaces (also on Form 8820 line 2b), the gaps, and
 * "no facts, nothing changes". The synthetic basel (a business and a K-1),
 * cilia (a farm) and jon (a stated Form 8932 credit next to Form 8820)
 * scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  DIFFERENTIAL_WAGE_CREDIT_KEYS,
  ORPHAN_DRUG_CREDIT_KEY,
  PAID_LEAVE_POLICY_KEY,
  makeBusinessFactKey,
  makeDifferentialWageEmployeeFactKey,
  makeEmpowermentZoneEmployeeFactKey,
  makeGeneralBusinessCreditFactKey,
  makePaidLeaveEmployeeFactKey,
  makeRentalFactKey,
  makeWorkOpportunityEmployeeFactKey,
  type BusinessFactValue,
  type EmpowermentZoneEmployeeFactValue,
  type GeneralBusinessCreditFactValue,
  type PaidLeaveEmployeeFactValue,
  type PaidLeavePolicyFactValue,
  type WorkOpportunityEmployeeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { FREIGHT_KEY, freight } from "../../../scenarios/synthetic/basel/facts.js";
import { baselScenario as basel } from "../../../scenarios/synthetic/basel/index.js";
import { WHEAT_KEY, grain } from "../../../scenarios/synthetic/cilia/facts.js";
import { ciliaScenario as cilia } from "../../../scenarios/synthetic/cilia/index.js";
import {
  LAB_KEY,
  orphanDrugCredit as jonOrphanDrug,
} from "../../../scenarios/synthetic/jon/facts.js";
import { jonScenario as jon } from "../../../scenarios/synthetic/jon/index.js";
import type { Scenario } from "../../../types.js";

const isEmployee = (fact: TaxFactRow) => fact.key.startsWith("differential_wage_employee.");
const isOrder = (fact: TaxFactRow) =>
  fact.key === DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder;
const isK1 = (fact: TaxFactRow) => fact.category === "k1";

const decision = (base: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (base: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const replaced = (facts: TaxFactRow[], key: string, value: unknown) =>
  facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));

function evaluate(base: Scenario, facts: TaxFactRow[], decisions = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8932-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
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
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, line: (id: string) => value("form-8932", id), missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const LINE_1 = "0.line.1_eligible_differential_wage_payments";
const LINE_2 = "0.line.2_line1_times_20_percent";
const LINE_3 = "0.line.3_credit_from_pass_through_entities";
const LINE_4 = "0.line.4_add_lines_2_and_3";
const WAGES = "0.line.26";
const LABOR = "0.line.22_labor_hired";
const ROW_1W = "2.part3.1w_form_8932_col_g";
const ROW_1W_PASSIVE = "2.part3.1w_form_8932_col_d";
const LINE_2B = "0.line.2b_form_8932_wages_portion_dollars";

const statedCredit = (amount: number, extra: Partial<GeneralBusinessCreditFactValue> = {}) =>
  row(basel, "other", makeGeneralBusinessCreditFactKey("form-8932"), {
    sourceForm: "8932",
    line: "1w",
    amount,
    passive: false,
    businessKey: FREIGHT_KEY,
    ...extra,
  } satisfies GeneralBusinessCreditFactValue);

describe("Form 8932: basel (a business and a K-1)", () => {
  const result = evaluate(basel, basel.facts);

  it("files from the employee facts and fills lines 1 to 4", () => {
    expect(result.files("form-8932")).toBe(true);
    expect(result.line(LINE_1)).toBe(28_451);
    expect(result.line(LINE_2)).toBe(5_690);
    expect(result.line(LINE_3)).toBe(1_840);
    expect(result.line(LINE_4)).toBe(7_530);
    expect(result.line("0.line.5_amount_allocated_to_patrons_beneficiaries")).toBeUndefined();
    expect(result.line("0.line.6_cooperatives_estates_trusts_credit")).toBeUndefined();
  });

  it("takes line 2 off Schedule C line 26 (line-2::b01)", () => {
    expect(result.value("schedule-c", WAGES)).toBe(214_000 - 5_690);
  });

  it("puts line 4 on Form 3800 Part III line 1w (face-page-1::b01)", () => {
    expect(result.value("form-3800", ROW_1W)).toBe(7_530);
    expect(result.value("schedule-3", "0.line.6a")).toBe(7_530);
  });
});

describe("Form 8932: no facts, nothing changes", () => {
  const facts = basel.facts.filter((fact) => !isEmployee(fact) && !isOrder(fact));
  const result = evaluate(basel, facts);

  it("does not file with only a K-1 credit (purpose-of-form::b01)", () => {
    expect(result.files("form-8932")).toBe(false);
    expect(result.value("form-3800", ROW_1W)).toBe(1_840);
  });

  it("leaves the stated wages whole", () => {
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("still files with the explicit decision, with line 3 only", () => {
    const decided = evaluate(basel, facts, [
      ...basel.decisions,
      decision(basel, "decisions.scope.must_file_8932", true),
    ]);
    expect(decided.files("form-8932")).toBe(true);
    expect(decided.line(LINE_1)).toBeUndefined();
    expect(decided.line(LINE_3)).toBe(1_840);
    expect(decided.line(LINE_4)).toBe(1_840);
  });

  it("leaves jon's stated Form 8932 credit as it was", () => {
    const stated = evaluate(jon, jon.facts);
    expect(stated.files("form-8932")).toBe(false);
    expect(stated.value("schedule-c", WAGES)).toBe(187_600);
    expect(stated.value("form-3800", ROW_1W)).toBe(2_400);
    expect(stated.value("form-8820", LINE_2B)).toBe(900);
  });
});

describe("Form 8932: who files and what it waits on", () => {
  it("waits on the final order answer (disallowance-for-failure-to-comply-with::b01)", () => {
    const result = evaluate(
      basel,
      basel.facts.filter((fact) => !isOrder(fact)),
    );
    expect(result.files("form-8932")).toBe(true);
    expect(result.missing("form-8932")).toContain(
      DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder,
    );
    expect(result.line(LINE_2)).toBeUndefined();
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("does not file and lowers no wages under a final order", () => {
    const result = evaluate(
      basel,
      replaced(basel.facts, DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder, true),
    );
    expect(result.files("form-8932")).toBe(false);
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
    expect(result.value("form-3800", ROW_1W)).toBe(1_840);
  });

  it("keeps the K-1 credit on line 3 under a final order (rule-decisions A138)", () => {
    const result = evaluate(
      basel,
      replaced(basel.facts, DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder, true),
      [...basel.decisions, decision(basel, "decisions.scope.must_file_8932", true)],
    );
    expect(result.files("form-8932")).toBe(true);
    expect(result.line(LINE_1)).toBeUndefined();
    expect(result.line(LINE_2)).toBeUndefined();
    expect(result.line(LINE_3)).toBe(1_840);
    expect(result.line(LINE_4)).toBe(1_840);
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("asks again for a malformed employee fact", () => {
    const key = makeDifferentialWageEmployeeFactKey("joran-velde");
    const result = evaluate(basel, replaced(basel.facts, key, { name: "Joran Velde" }));
    expect(result.missing("form-8932")).toContain(key);
    expect(result.line(LINE_1)).toBeUndefined();
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("leaves the form off the return when no employee is qualified (line 4 is 0)", () => {
    const facts = basel.facts.map((fact) =>
      isEmployee(fact)
        ? { ...fact, value: { ...(fact.value as object), employedPrior91Days: false } }
        : fact,
    );
    const result = evaluate(
      basel,
      facts.filter((fact) => !isK1(fact)),
    );
    expect(result.files("form-8932")).toBe(false);
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });
});

describe("Form 8932: the stated credit it replaces", () => {
  it("makes a stated own credit next to employee facts a gap, and lowers the wages once", () => {
    const result = evaluate(basel, [...basel.facts, statedCredit(5_690)]);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-c", WAGES)).toBe(214_000 - 5_690);
  });

  it("keeps a stated credit of a pass-through entity on line 3 (other notice)", () => {
    const notice = statedCredit(300, { businessKey: undefined, passThroughEin: "00-0001099" });
    const result = evaluate(basel, [...basel.facts, notice]);
    expect(result.line(LINE_3)).toBe(2_140);
    expect(result.line(LINE_4)).toBe(7_830);
    expect(result.value("form-3800", ROW_1W)).toBe(7_830);
  });

  it("rounds each pass-through credit before the add (rule-decisions A137)", () => {
    const notice = (slug: string, ein: string) =>
      row(basel, "other", makeGeneralBusinessCreditFactKey(slug), {
        sourceForm: "8932",
        line: "1w",
        amount: 480.4,
        passive: false,
        passThroughEin: ein,
      } satisfies GeneralBusinessCreditFactValue);
    const result = evaluate(basel, [
      ...basel.facts,
      notice("form-8932-a", "00-0004801"),
      notice("form-8932-b", "00-0004802"),
    ]);
    // 1,840 + 480 + 480, not 1,840 + 961: line 4 matches Form 3800 line 1w.
    expect(result.line(LINE_3)).toBe(2_800);
    expect(result.line(LINE_4)).toBe(8_490);
    expect(result.value("form-3800", ROW_1W)).toBe(8_490);
  });

  it("checks Form 8820 line 2b against the figured credit of the same business", () => {
    const employee = (payments: number) =>
      row(jon, "self_employment", makeDifferentialWageEmployeeFactKey("reservist"), {
        name: "Reservist",
        activityKey: LAB_KEY,
        differentialWagePayments: payments,
        employedPrior91Days: true,
      });
    const order = row(
      jon,
      "self_employment",
      DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder,
      false,
    );
    const withoutStated = jon.facts.filter(
      (fact) => !fact.key.startsWith("general_business_credit."),
    );
    const figured = evaluate(jon, [...withoutStated, employee(12_000), order]);
    expect(figured.line(LINE_2)).toBe(2_400);
    expect(figured.value("form-8820", LINE_2B)).toBe(900);
    expect(figured.value("schedule-c", WAGES)).toBe(187_600);
    expect(figured.value("form-3800", ROW_1W)).toBe(2_400);
    const tooSmall = evaluate(jon, [...withoutStated, employee(4_000), order]);
    expect(isGap(tooSmall.field("form-8820", LINE_2B))).toBe(true);
  });
});

describe("Form 8932: gaps and other branches", () => {
  it("makes line 1w a gap when the decision says no but the facts lower the wages", () => {
    const result = evaluate(basel, basel.facts, [
      ...basel.decisions,
      decision(basel, "decisions.scope.must_file_8932", false),
    ]);
    expect(result.files("form-8932")).toBe(false);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
  });

  it("makes lines 1 and 2 a gap for an employee of a rental", () => {
    const rentalKey = makeRentalFactKey("duplex");
    const facts = basel.facts.map((fact) =>
      fact.key === makeDifferentialWageEmployeeFactKey("marith-sone")
        ? { ...fact, value: { ...(fact.value as object), activityKey: rentalKey } }
        : fact,
    );
    const result = evaluate(basel, facts);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
  });

  it("makes lines 1 and 2 a gap when the stated wages cannot take the reduction, and suppresses the wage reduction", () => {
    const small = { ...freight, expenses: { ...freight.expenses, wages: 4_000 } };
    const result = evaluate(basel, replaced(basel.facts, FREIGHT_KEY, small));
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-c", WAGES)).toBe(4_000);
  });

  it("makes the credit of a passive business a passive source, so Form 8582-CR files", () => {
    const passive = { ...freight, materiallyParticipated: false };
    const result = evaluate(basel, replaced(basel.facts, FREIGHT_KEY, passive));
    expect(result.line(LINE_2)).toBe(5_690);
    expect(result.files("form-8582-cr")).toBe(true);
    // A passive business's own line 31 waits (Form 8582), so column (d) and the tax wait on it, as for Form 5884.
    expect(result.value("form-3800", ROW_1W_PASSIVE)).toBeUndefined();
    expect(result.value("schedule-c", WAGES)).toBe(214_000 - 5_690);
  });

  it("takes a farm's part off Schedule F line 22 (cilia)", () => {
    const result = evaluate(cilia, cilia.facts);
    expect(result.line(LINE_1)).toBe(18_251);
    expect(result.line(LINE_2)).toBe(3_650);
    expect(result.line(LINE_3)).toBeUndefined();
    expect(result.line(LINE_4)).toBe(3_650);
    expect(result.value("schedule-f", LABOR)).toBe(64_000 - 3_650);
    const none = evaluate(
      cilia,
      cilia.facts.filter((fact) => !isEmployee(fact) && !isOrder(fact)),
    );
    expect(none.value("schedule-f", LABOR)).toBe(64_000);
    expect(none.files("form-8932")).toBe(false);
  });
});

/*
 * Section 280C(a) takes the credit off the wage deduction, and California does
 * not apply it (ca-rtc-2025::sec::s17270::b), so Schedule CA column B gives
 * back the wages line 2 took off: line 3 for a business, line 6 for a farm.
 */
describe("Form 8932: California gives the wage reduction back", () => {
  const asCaResident = (base: Scenario) =>
    base.decisions.map((each) =>
      each.decisionKey === "decisions.scope.must_file_ca_540"
        ? { ...each, decision: true }
        : each.decisionKey === "decisions.scope.ca_residency"
          ? { ...each, decision: "full_year_resident" }
          : each,
    );

  it("on Schedule CA line 3 for a business (basel) and line 6 for a farm (cilia)", () => {
    const business = evaluate(basel, basel.facts, asCaResident(basel));
    expect(business.value("schedule-ca", "0.line.b3_subtractions")).toBe(5_690);
    const farm = evaluate(cilia, cilia.facts, asCaResident(cilia));
    expect(farm.value("schedule-ca", "0.line.b6_subtractions")).toBe(3_650);
  });
});

describe("Form 8932: controlled group and cross-activity employee guard (8932-F1)", () => {
  it("gaps lines 1, 2, 4 and Form 3800 line 1w and suppresses wage reduction when controlledGroup is true", () => {
    const key = makeDifferentialWageEmployeeFactKey("joran-velde");
    const facts = basel.facts.map((fact) =>
      fact.key === key
        ? { ...fact, value: { ...(fact.value as object), controlledGroup: true } }
        : fact,
    );
    const result = evaluate(basel, facts);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("gaps lines 1, 2, 4 and Form 3800 line 1w and suppresses wage reduction for the same employee across two activities", () => {
    const secondKey = makeBusinessFactKey("thornwick-logistics");
    const secondBusiness: BusinessFactValue = {
      ...freight,
      name: "Thornwick Logistics",
      activity: "Freight brokerage",
      expenses: { wages: 80_000 },
    };
    const duplicate = row(
      basel,
      "self_employment",
      makeDifferentialWageEmployeeFactKey("joran-dup"),
      {
        name: "  joran   velde ",
        activityKey: secondKey,
        differentialWagePayments: 15_000,
        employedPrior91Days: true,
      },
    );
    const result = evaluate(basel, [
      ...basel.facts,
      row(basel, "self_employment", secondKey, secondBusiness),
      duplicate,
    ]);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("treats non-boolean controlledGroup or wagesCapitalized as malformed and asks again", () => {
    const key = makeDifferentialWageEmployeeFactKey("joran-velde");
    const badControlled = basel.facts.map((fact) =>
      fact.key === key
        ? { ...fact, value: { ...(fact.value as object), controlledGroup: "yes" } }
        : fact,
    );
    const res1 = evaluate(basel, badControlled);
    expect(res1.missing("form-8932")).toContain(key);
    expect(res1.line(LINE_1)).toBeUndefined();
    expect(res1.value("schedule-c", WAGES)).toBe(214_000);

    const badCapitalized = basel.facts.map((fact) =>
      fact.key === key
        ? { ...fact, value: { ...(fact.value as object), wagesCapitalized: "yes" } }
        : fact,
    );
    const res2 = evaluate(basel, badCapitalized);
    expect(res2.missing("form-8932")).toContain(key);
    expect(res2.line(LINE_1)).toBeUndefined();
    expect(res2.value("schedule-c", WAGES)).toBe(214_000);
  });
});

describe("Form 8932: USERRA final order and stated own-employee credits (8932-F2)", () => {
  it("disallows a stated own-employee Form 8932 credit without employee facts when underReemploymentOrder is true", () => {
    const orderTrue = row(
      jon,
      "self_employment",
      DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder,
      true,
    );
    const withOrder = evaluate(jon, [...jon.facts, orderTrue]);
    expect(withOrder.files("form-8932")).toBe(false);
    expect(withOrder.value("form-3800", ROW_1W)).toBeUndefined();
    expect(withOrder.value("schedule-c", WAGES)).toBe(190_000);
    // Jon's Form 8820 claims $900 on line 2b, which is now a gap because no Form 8932 credit is allowed.
    expect(isGap(withOrder.field("form-8820", LINE_2B))).toBe(true);

    // With Form 8820 line 2b cleared to 0, Form 8820 computes without waiting on Form 8932.
    const clearedFacts = [
      ...replaced(jon.facts, ORPHAN_DRUG_CREDIT_KEY, {
        ...jonOrphanDrug,
        differentialWageCreditOnSameWages: 0,
      }),
      orderTrue,
    ];
    const cleared = evaluate(jon, clearedFacts);
    expect(cleared.value("form-3800", ROW_1W)).toBeUndefined();
    expect(cleared.value("schedule-c", WAGES)).toBe(190_000);
    expect(cleared.value("form-8820", "0.line.2c_subtract_2b_from_2a_dollars")).toBeGreaterThan(0);
  });

  it("keeps a pass-through stated Form 8932 credit under a final order (decision A138)", () => {
    const withoutEmployees = basel.facts.filter((fact) => !isEmployee(fact));
    const notice = statedCredit(300, { businessKey: undefined, passThroughEin: "00-0001099" });
    const result = evaluate(basel, [
      ...replaced(withoutEmployees, DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder, true),
      notice,
    ]);
    expect(result.value("form-3800", ROW_1W)).toBe(1_840 + 300);
  });

  it("runs the statedTwice gap check when employee facts exist even under a final order, missing order, or must_file=false", () => {
    // Under a final order (order === true)
    const underOrder = evaluate(basel, [
      ...replaced(basel.facts, DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder, true),
      statedCredit(2_400),
    ]);
    expect(isGap(underOrder.field("form-3800", ROW_1W))).toBe(true);
    expect(underOrder.value("schedule-c", WAGES)).toBe(214_000);

    // Missing order answer (order === undefined)
    const missingOrder = evaluate(basel, [
      ...basel.facts.filter((fact) => !isOrder(fact)),
      statedCredit(2_400),
    ]);
    expect(isGap(missingOrder.field("form-3800", ROW_1W))).toBe(true);
    expect(missingOrder.missing("form-8932")).toContain(
      DIFFERENTIAL_WAGE_CREDIT_KEYS.underReemploymentOrder,
    );
    expect(missingOrder.value("schedule-c", WAGES)).toBe(214_000);

    // Explicit must_file_8932 = false
    const declined = evaluate(
      basel,
      [...basel.facts, statedCredit(2_400)],
      [...basel.decisions, decision(basel, "decisions.scope.must_file_8932", false)],
    );
    expect(isGap(declined.field("form-3800", ROW_1W))).toBe(true);
  });
});

describe("Form 8932: capitalized wages and eligible-payments shortfall (8932-F3)", () => {
  it("gaps lines 1, 2, 4 and Form 3800 line 1w and suppresses wage reduction when wagesCapitalized is true for a qualified employee", () => {
    const key = makeDifferentialWageEmployeeFactKey("joran-velde");
    const facts = basel.facts.map((fact) =>
      fact.key === key
        ? { ...fact, value: { ...(fact.value as object), wagesCapitalized: true } }
        : fact,
    );
    const result = evaluate(basel, facts);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-c", WAGES)).toBe(214_000);
  });

  it("ignores wagesCapitalized on an employee who is not a qualified employee", () => {
    const key = makeDifferentialWageEmployeeFactKey("tavin-orrel");
    const facts = basel.facts.map((fact) =>
      fact.key === key
        ? { ...fact, value: { ...(fact.value as object), wagesCapitalized: true } }
        : fact,
    );
    const result = evaluate(basel, facts);
    expect(result.line(LINE_1)).toBe(28_451);
    expect(result.line(LINE_2)).toBe(5_690);
    expect(result.value("schedule-c", WAGES)).toBe(214_000 - 5_690);
  });

  it("gaps and suppresses wage reduction when stated Schedule C wages cover the 20% credit but are below eligible payments", () => {
    // Basel's eligible payments are $28,450.50 (line 2 = $5,690); $10,000 covers $5,690 but not $28,450.50.
    const partial = { ...freight, expenses: { ...freight.expenses, wages: 10_000 } };
    const result = evaluate(basel, replaced(basel.facts, FREIGHT_KEY, partial));
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-c", WAGES)).toBe(10_000);
  });

  it("gaps and suppresses wage reduction when Schedule C wages are omitted", () => {
    const noWages = { ...freight, expenses: { ...freight.expenses, wages: undefined } };
    const result = evaluate(basel, replaced(basel.facts, FREIGHT_KEY, noWages));
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
  });

  it("gaps and suppresses Schedule F wage reduction when laborHired is below eligible payments", () => {
    // Cilia's eligible payments are $18,250.80 (line 2 = $3,650); $10,000 covers $3,650 but not $18,250.80.
    const partial = { ...grain, expenses: { ...grain.expenses, laborHired: 10_000 } };
    const result = evaluate(cilia, replaced(cilia.facts, WHEAT_KEY, partial));
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    expect(result.value("schedule-f", LABOR)).toBe(10_000);
  });
});

describe("Form 8932: combined IRC § 280C(a) employment credits exceeding stated wages (8932-F4)", () => {
  /*
   * Basel with one $8,000 differential wage employee (line 2 = $1,600) on a
   * business with $8,500 stated wages: eligible payments ($8,000) fit inside
   * $8,500, so only combined section 280C(a) credits > $8,500 triggers the gap.
   */
  const singleEmployeeBasel = (statedWages: number) => [
    ...basel.facts
      .filter((fact) => !isEmployee(fact))
      .map((fact) =>
        fact.key === FREIGHT_KEY
          ? {
              ...fact,
              value: { ...freight, expenses: { ...freight.expenses, wages: statedWages } },
            }
          : fact,
      ),
    row(basel, "self_employment", makeDifferentialWageEmployeeFactKey("single-emp"), {
      name: "Single Emp",
      activityKey: FREIGHT_KEY,
      differentialWagePayments: 8_000,
      employedPrior91Days: true,
    }),
  ];

  it("gaps Form 8932 and suppresses its wage reduction when Form 8932 + Form 5884 + Form 8844 exceed stated Schedule C wages", () => {
    // Form 5884: $6,000 qualified wages × 40% = $2,400 (active since $6,000 <= $8,500).
    const wotc = row(basel, "self_employment", makeWorkOpportunityEmployeeFactKey("wotc-emp"), {
      name: "Wotc Emp",
      activityKey: FREIGHT_KEY,
      targetedGroup: "snap",
      hoursWorked: 500,
      firstYearWages: 6_000,
    } satisfies WorkOpportunityEmployeeFactValue);
    // Form 8844: two zone employees with $15,000 each -> $30,000 × 20% = $6,000.
    const zone = (slug: string, name: string) =>
      row(basel, "self_employment", makeEmpowermentZoneEmployeeFactKey(slug), {
        name,
        employerKey: FREIGHT_KEY,
        zone: "Fresno, CA",
        livesAndWorksInZone: true,
        fivePercentOwner: false,
        relatedToTaxpayer: false,
        excludedBusiness: false,
        employedAtLeast90Days: true,
        zoneWages: 15_000,
        workOpportunityCreditWages: 0,
      } satisfies EmpowermentZoneEmployeeFactValue);
    // Combined § 280C(a) credits = $1,600 (8932) + $2,400 (5884) + $6,000 (8844) = $10,000 > $8,500.
    const result = evaluate(basel, [
      ...singleEmployeeBasel(8_500),
      wotc,
      zone("zone-1", "Zone One"),
      zone("zone-2", "Zone Two"),
    ]);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    // Form 8932's $1,600 reduction is suppressed; only Form 5884 ($2,400) + Form 8844 ($6,000) reduce $8,500 to $100.
    expect(result.value("schedule-c", WAGES)).toBe(8_500 - 2_400 - 6_000);
  });

  it("gaps Form 8932 and suppresses its wage reduction when Form 8932 + figured Form 8994 + Form 8844 exceed stated Schedule C wages", () => {
    const policy = row(basel, "self_employment", PAID_LEAVE_POLICY_KEY, {
      providesTwoWeeks: true,
      paysHalfOfNormalWages: true,
      nonInterferenceMet: true,
    } satisfies PaidLeavePolicyFactValue);
    // Form 8994: 100% rate -> 25% credit on $8,000 = $2,000.
    const leaveEmp = row(basel, "self_employment", makePaidLeaveEmployeeFactKey("leave-emp"), {
      name: "Leave Emp",
      employerKey: FREIGHT_KEY,
      priorYearCompensation: 50_000,
      normalHourlyWage: 40,
      leave: [
        {
          paymentRatePercent: 100,
          weeks: 5,
          hours: 200,
          wagesPaid: 8_000,
          employedOneYearOrMore: true,
          otherCreditWages: 0,
        },
      ],
    } satisfies PaidLeaveEmployeeFactValue);
    // Form 8844: two zone employees -> $6,000 credit.
    const zone = (slug: string, name: string) =>
      row(basel, "self_employment", makeEmpowermentZoneEmployeeFactKey(slug), {
        name,
        employerKey: FREIGHT_KEY,
        zone: "Fresno, CA",
        livesAndWorksInZone: true,
        fivePercentOwner: false,
        relatedToTaxpayer: false,
        excludedBusiness: false,
        employedAtLeast90Days: true,
        zoneWages: 15_000,
      } satisfies EmpowermentZoneEmployeeFactValue);
    // Combined § 280C(a) credits = $1,600 (8932) + $2,000 (8994) + $6,000 (8844) = $9,600 > $8,500.
    const result = evaluate(basel, [
      ...singleEmployeeBasel(8_500),
      policy,
      leaveEmp,
      zone("zone-1", "Zone One"),
      zone("zone-2", "Zone Two"),
    ]);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    // Form 8932's $1,600 reduction is suppressed; only Form 8844 ($6,000) + Form 8994 ($2,000) reduce $8,500 to $500.
    expect(result.value("schedule-c", WAGES)).toBe(8_500 - 6_000 - 2_000);
  });

  it("gaps Form 8932 and suppresses its wage reduction when Form 8932 + stated Form 8994 exceed stated Schedule C wages", () => {
    const stated8994 = row(basel, "other", makeGeneralBusinessCreditFactKey("form-8994"), {
      sourceForm: "8994",
      line: "4j",
      amount: 7_500,
      passive: false,
      businessKey: FREIGHT_KEY,
    } satisfies GeneralBusinessCreditFactValue);
    // Combined § 280C(a) credits = $1,600 (8932) + $7,500 (stated 8994) = $9,100 > $8,500.
    const result = evaluate(basel, [...singleEmployeeBasel(8_500), stated8994]);
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    // Form 8932's $1,600 reduction is suppressed; only stated Form 8994 ($7,500) reduces $8,500 to $1,000.
    expect(result.value("schedule-c", WAGES)).toBe(8_500 - 7_500);
  });

  it("gaps Form 8932 and suppresses Schedule F wage reduction when Form 8932 + stated farm employmentCredits exceed laborHired", () => {
    /*
     * Cilia's eligible payments are $18,250.80 (line 2 = $3,650); laborHired = $20,000 covers $18,250.80,
     * but $3,650 + $17,000 stated employmentCredits = $20,650 > $20,000.
     */
    const farmWithCredits = {
      ...grain,
      expenses: { ...grain.expenses, laborHired: 20_000 },
      employmentCredits: 17_000,
    };
    const result = evaluate(cilia, replaced(cilia.facts, WHEAT_KEY, farmWithCredits));
    expect(isGap(result.field("form-8932", LINE_1))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_2))).toBe(true);
    expect(isGap(result.field("form-8932", LINE_4))).toBe(true);
    expect(isGap(result.field("form-3800", ROW_1W))).toBe(true);
    // Form 8932's $3,650 reduction is suppressed; only stated employmentCredits ($17,000) reduces $20,000 to $3,000.
    expect(result.value("schedule-f", LABOR)).toBe(20_000 - 17_000);
  });
});
