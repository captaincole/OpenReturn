/*
 * Form 8689 on a whole return: who files, the waits, the credit on Schedule
 * 3 line 13z, and "no facts, nothing changes". The synthetic fain scenario is
 * the base.
 */

import { describe, expect, it } from "vitest";
import {
  ARCHER_MSA_KEYS,
  CLAIM_OF_RIGHT_KEYS,
  EIC_KEYS,
  PRIOR_YEAR_KEYS,
  USVI_INCOME_ALLOCATION_KEY,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeForm1098TFactKey,
  makeRetirementDistributionFactKey,
  makeTaxFavoredAccountsFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type RetirementDistributionFactValue,
  type TaxFavoredAccountsFactValue,
  type UsviIncomeAllocationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { line32Of, line33Of, type Info } from "../../../../src/federal/8689/allocation.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { fainDecisions } from "../../../scenarios/synthetic/fain/decisions.js";
import {
  FAIN_TAX_YEAR,
  FAIN_USER_ID,
  fainFacts,
  fainUsvi,
} from "../../../scenarios/synthetic/fain/facts.js";
import { wrenDecisions } from "../../../scenarios/synthetic/wren/decisions.js";
import { WREN_TAX_YEAR, wrenFacts } from "../../../scenarios/synthetic/wren/facts.js";

const withoutUsvi = fainFacts.filter((fact) => fact.key !== USVI_INCOME_ALLOCATION_KEY);

const usviFact = (value: unknown): TaxFactRow => ({
  id: "f-test-usvi",
  userId: FAIN_USER_ID,
  taxYear: FAIN_TAX_YEAR,
  category: "foreign",
  key: USVI_INCOME_ALLOCATION_KEY,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const withUsvi = (value: Partial<UsviIncomeAllocationFactValue>) => [
  ...withoutUsvi,
  usviFact({ ...fainUsvi, ...value }),
];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: FAIN_USER_ID,
    taxYear: FAIN_TAX_YEAR,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = fainDecisions) {
  const result = evaluateScenario({
    filing: { id: "form-8689-test", taxYear: FAIN_TAX_YEAR },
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
  return { files, field, value, pending: pendingInputs(result) };
}

const CREDIT = "0.line.13z_amount";

describe("Form 8689: who files", () => {
  it("files with USVI income for a person who is not a bona fide resident", () => {
    expect(evaluate(fainFacts).files("form-8689")).toBe(true);
  });

  it("a bona fide resident all year files none, and Schedule 3 keeps its old reasons", () => {
    const run = evaluate(withUsvi({ bonaFideResidentAllYear: true }));
    expect(run.files("form-8689")).toBe(false);
    expect(run.files("schedule-3")).not.toBe(true);
  });

  it("no USVI income files none", () => {
    const run = evaluate([
      ...withoutUsvi,
      usviFact({
        bonaFideResidentAllYear: false,
        paysBalanceWithReturn: true,
        incomeTaxWithheld: 500,
      }),
    ]);
    expect(run.files("form-8689")).toBe(false);
  });

  it("a fact without its required answers files the form and is listed again", () => {
    const run = evaluate([...withoutUsvi, usviFact({ wages: 18000 })]);
    expect(run.files("form-8689")).toBe(true);
    expect(run.pending.pendingFacts).toContain(USVI_INCOME_ALLOCATION_KEY);
    expect(run.value("form-8689", "0.line.1_wages_salaries_tips")).toBeUndefined();
    expect(run.value("schedule-3", CREDIT)).toBeUndefined();
    expect(run.value("form-1040", "line.31")).toBeUndefined();
  });

  it("the decision files it with no fact, and the fact is asked for", () => {
    const run = evaluate(withoutUsvi, [
      ...fainDecisions,
      decision("decisions.scope.must_file_8689", true),
    ]);
    expect(run.files("form-8689")).toBe(true);
    expect(run.pending.pendingFacts).toContain(USVI_INCOME_ALLOCATION_KEY);
  });

  it("the decision wins over the fact", () => {
    const run = evaluate(fainFacts, [
      ...fainDecisions,
      decision("decisions.scope.must_file_8689", false),
    ]);
    expect(run.files("form-8689")).toBe(false);
  });
});

describe("Form 8689 on the return", () => {
  const run = evaluate(fainFacts);

  it("Parts III and IV read the return's own lines", () => {
    expect(run.value("form-8689", "0.line.31_total_tax")).toBe(run.value("form-1040", "line.24"));
    expect(run.value("form-8689", "0.line.34_total_agi")).toBe(run.value("form-1040", "line.11a"));
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBe(
      run.value("schedule-2", "0.line.4_self_employment_tax"),
    );
    expect(run.value("form-8689", "0.line.35_usvi_ratio_whole")).toBe("");
    expect(run.value("form-8689", "0.line.35_usvi_ratio_decimal")).toBe("360");
  });

  it("lines 41 and 46 go on Schedule 3 line 13z, and through line 15 to Form 1040 line 31", () => {
    const line41 = run.value("form-8689", "0.line.41_smaller_of_36_or_40") as number;
    const line46 = run.value("form-8689", "0.line.46_amount_to_pay_with_return") as number;
    expect(line41 + line46).toBe(run.value("form-8689", "0.line.36_tax_allocated_to_usvi"));
    expect(run.value("schedule-3", "0.line.13z_description")).toBe("Form 8689");
    expect(run.value("schedule-3", CREDIT)).toBe(line41 + line46);
    expect(run.value("schedule-3", "0.line.14")).toBe(line41 + line46);
    expect(run.value("schedule-3", "0.line.15")).toBe(line41 + line46);
    expect(run.value("form-1040", "line.31")).toBe(line41 + line46);
  });

  it("USVI payments are never federal payments: Form 1040 line 25 holds only the federal withholding", () => {
    expect(run.value("form-1040", "line.25a")).toBe(10000);
  });

  it("not paying the balance with the return leaves line 46 blank and the credit at line 41", () => {
    const unpaid = evaluate(withUsvi({ paysBalanceWithReturn: false }));
    expect(unpaid.value("form-8689", "0.line.46_amount_to_pay_with_return")).toBeUndefined();
    expect(unpaid.value("schedule-3", CREDIT)).toBe(3300);
  });

  it("Form 2210 line 6 includes the credit (irs-2210-inst-2025::sec::line-6::b01), and Part I figures", () => {
    /* Federal withholding cut to $2,000, and a joint 2024 return (box E) files Form 2210. */
    const facts = fainFacts.map((fact) =>
      fact.key === makeW2FactKey("gulfport-vessel-design")
        ? { ...fact, value: { ...(fact.value as object), box2: 2000 } }
        : fact,
    );
    const priorYear = (key: string, value: unknown): TaxFactRow => ({
      ...usviFact(value),
      id: `f-test-${key}`,
      category: "estimated_payments",
      key,
    });
    const penalty = evaluate([
      ...facts,
      priorYear(PRIOR_YEAR_KEYS.filedJointReturn, true),
      priorYear(PRIOR_YEAR_KEYS.federalTax, 9000),
      priorYear(PRIOR_YEAR_KEYS.federalAgi, 80000),
    ]);
    expect(penalty.files("form-2210")).toBe(true);
    expect(penalty.value("schedule-3", CREDIT)).toBe(3628);
    expect(penalty.field("form-2210", "0.line.6_withholding_taxes")).toMatchObject({
      ok: true,
      value: 2000 + 3628,
    });
  });

  it("no payment and none with the return: Schedule 3 does not file for it", () => {
    const run2 = evaluate(
      withUsvi({
        paysBalanceWithReturn: false,
        incomeTaxWithheld: undefined,
        estimatedTaxPayments: undefined,
        extensionPayment: undefined,
      }),
    );
    expect(run2.files("form-8689")).toBe(true);
    expect(run2.value("form-8689", "0.line.41_smaller_of_36_or_40")).toBe(0);
    expect(run2.files("schedule-3")).not.toBe(true);
  });
});

describe("Form 8689: no facts, nothing changes", () => {
  it("a Schedule 3 with no Form 8689 and no other line 13 amount leaves lines 13z and 14 blank", () => {
    const result = evaluateScenario({
      filing: { id: "form-8689-wren", taxYear: WREN_TAX_YEAR },
      facts: wrenFacts,
      decisions: wrenDecisions,
      authEmail: null,
    });
    const schedule3 = result.forms.get("schedule-3");
    expect(schedule3?.mustFile.ok && schedule3.mustFile.value).toBe(true);
    const blank = (id: string) => {
      const found = schedule3?.fields.find((each) => each.fieldId === `schedule-3.${id}`)?.result;
      return found !== undefined && !found.ok && found.unsupported !== true;
    };
    expect(blank("0.line.13z_amount")).toBe(true);
    expect(blank("0.line.13z_description")).toBe(true);
    expect(blank("0.line.14")).toBe(true);
  });

  it("without the fact, Schedule 3 lines 13z and 14 keep their reasons and Form 1040 line 31 is blank", () => {
    const run = evaluate(withoutUsvi);
    expect(run.files("form-8689")).toBe(false);
    expect(run.value("form-1040", "line.31")).toBeUndefined();
    expect(run.value("form-1040", "line.24")).toBe(
      evaluate(fainFacts).value("form-1040", "line.24"),
    );
  });
});

const extraFact = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: FAIN_USER_ID,
  taxYear: FAIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-07T00:00:00Z",
});

const jointDecisions = fainDecisions.map((row) =>
  row.decisionKey === "decisions.scope.filing_status"
    ? { ...row, decision: "married_filing_jointly" }
    : row,
);

const jointBaseFacts = fainFacts.filter(
  (fact) => fact.key !== makeTraditionalIraFactKey("taxpayer"),
);

const spouseW2: W2FactValue = {
  owner: "spouse",
  employerName: "St. John Marine Systems LLC",
  employerEin: "00-0008699",
  employerAddress: { line1: "10 Cruz Bay", city: "St. John", state: "VI", zip: "00830" },
  employee: {
    firstName: "Nora",
    lastName: "Kessaly",
    ssn: "400-00-8699",
    address: { line1: "2214 Bayshore Palms Court", city: "Tampa", state: "FL", zip: "33629" },
  },
  box1: 80000,
  box2: 12000,
  box3: 80000,
  box4: 4960,
  box5: 80000,
  box6: 1160,
};

describe("Form 8689: law audit fixes", () => {
  it("8689-F1: joint return with a positive Archer MSA deduction marks line 29 and downstream lines unsupported", () => {
    const facts: TaxFactRow[] = [
      ...jointBaseFacts,
      extraFact("identity", "identity.spouse.name.first", "Nora"),
      extraFact("identity", "identity.spouse.name.last", "Kessaly"),
      extraFact("identity", "identity.spouse.ssn", "400-00-8699"),
      extraFact("identity", "identity.spouse.dob", "03/14/1988"),
      extraFact("wages", makeW2FactKey("st-john-marine"), spouseW2),
      extraFact("medical", ARCHER_MSA_KEYS.coverage, [
        { months: 12, coverage: "self-only", annualDeductible: 4000, owner: "spouse" },
      ]),
      extraFact("medical", ARCHER_MSA_KEYS.ownContributions, 2600),
      extraFact("medical", ARCHER_MSA_KEYS.compensation, 80000),
    ];
    const run = evaluate(facts, jointDecisions);
    expect(run.value("schedule-1", "1.line.23")).toBe(2600);
    expect(run.field("form-8689", "0.line.29_total_adjustments")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("form-8689", "0.line.30_usvi_agi")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("form-8689", "0.line.36_tax_allocated_to_usvi")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("form-8689", "0.line.41_smaller_of_36_or_40")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("joint return where only the spouse contributes to an IRA: line 25 is a gap, not a share by the taxpayer's pay", () => {
    const facts: TaxFactRow[] = [
      ...jointBaseFacts,
      extraFact("identity", "identity.spouse.dob", "03/14/1988"),
      extraFact("wages", makeW2FactKey("st-john-marine"), spouseW2),
      extraFact("retirement", makeTraditionalIraFactKey("spouse"), { contributions: 5000 }),
    ];
    const run = evaluate(facts, jointDecisions);
    expect(run.value("schedule-1", "1.line.20")).toBe(5000);
    for (const line of ["0.line.25_ira_deduction", "0.line.29_total_adjustments"]) {
      expect(run.field("form-8689", line)).toMatchObject({ ok: false, unsupported: true });
    }
  });

  it("8689-F1: single return with a positive Archer MSA deduction still apportions line 29", () => {
    const facts: TaxFactRow[] = [
      ...fainFacts,
      extraFact("medical", ARCHER_MSA_KEYS.coverage, [
        { months: 12, coverage: "self-only", annualDeductible: 4000 },
      ]),
      extraFact("medical", ARCHER_MSA_KEYS.ownContributions, 2600),
      extraFact("medical", ARCHER_MSA_KEYS.compensation, 52000),
    ];
    const run = evaluate(facts);
    expect(run.value("schedule-1", "1.line.23")).toBe(2600);
    expect(typeof run.value("form-8689", "0.line.29_total_adjustments")).toBe("number");
  });

  it("8689-F2: line 32 includes both spouses' Form 5329 Parts III-IX taxes on a joint return", () => {
    const taxpayerAccounts: TaxFavoredAccountsFactValue = {
      minimumRequiredOther: 1200,
      distributedOther: 0,
    };
    const spouseAccounts: TaxFavoredAccountsFactValue = {
      minimumRequiredOther: 4000,
      distributedOther: 0,
    };
    const earlyDistribution: RetirementDistributionFactValue = {
      owner: "taxpayer",
      payerName: "Harbor Trust",
      box1: 5000,
      box2a: 5000,
      box7: "1",
      box7IraSepSimple: true,
    };
    const facts: TaxFactRow[] = [
      ...jointBaseFacts,
      extraFact("identity", "identity.spouse.name.first", "Nora"),
      extraFact("identity", "identity.spouse.name.last", "Kessaly"),
      extraFact("identity", "identity.spouse.ssn", "400-00-8699"),
      extraFact("identity", "identity.spouse.dob", "03/14/1988"),
      extraFact(
        "retirement",
        makeRetirementDistributionFactKey("harbor-trust", "1"),
        earlyDistribution,
      ),
      extraFact("retirement", makeTaxFavoredAccountsFactKey("taxpayer"), taxpayerAccounts),
      extraFact("retirement", makeTaxFavoredAccountsFactKey("spouse"), spouseAccounts),
    ];
    const run = evaluate(facts, jointDecisions);
    const seTax = run.value("schedule-2", "0.line.4_self_employment_tax") as number;
    // Schedule 2 line 8 has Part I ($500) + taxpayer Part IX ($300) + spouse Part IX ($1,000) = $1,800.
    expect(run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(1800);
    // Line 32 includes both spouses' Parts III-IX ($300 + $1,000) and excludes Part I ($500).
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBe(seTax + 1300);
  });

  it("8689-F3: lines 37-39 round to whole dollars and line 40 sums the rounded amounts", () => {
    const run = evaluate(
      withUsvi({
        incomeTaxWithheld: 100.4,
        estimatedTaxPayments: 200.4,
        extensionPayment: undefined,
      }),
    );
    expect(run.value("form-8689", "0.line.37_usvi_income_tax_withheld")).toBe(100);
    expect(run.value("form-8689", "0.line.38_estimated_tax_payments")).toBe(200);
    expect(run.value("form-8689", "0.line.40_total_payments_to_usvi")).toBe(300);
    expect(run.value("form-8689", "0.line.41_smaller_of_36_or_40")).toBe(300);
    const line36 = run.value("form-8689", "0.line.36_tax_allocated_to_usvi") as number;
    expect(run.value("form-8689", "0.line.45_amount_you_owe_usvi")).toBe(line36 - 300);
  });

  it("8689-F4: lines 32 and 33 wait while EIC is waiting for an answer", () => {
    // Low-income single filer: line 24 commits, while EIC waits on mainHomeInUs (and Form 1040 line 33 waits).
    const lowWageFacts: TaxFactRow[] = [
      ...withoutUsvi.filter(
        (fact) =>
          fact.key !== makeW2FactKey("gulfport-vessel-design") &&
          fact.key !== makeW2FactKey("crown-bay-marine") &&
          fact.key !== makeBusinessFactKey("kessaly-surveys") &&
          fact.key !== makeTraditionalIraFactKey("taxpayer"),
      ),
      extraFact("wages", makeW2FactKey("low-wage"), {
        owner: "taxpayer",
        employerName: "Tampa Bay Dock LLC",
        employerEin: "00-0008695",
        employerAddress: { line1: "1 Pier Rd", city: "Tampa", state: "FL", zip: "33602" },
        employee: {
          firstName: "Fain",
          lastName: "Kessaly",
          ssn: "400-00-8689",
          address: { line1: "2214 Bayshore Palms Court", city: "Tampa", state: "FL", zip: "33629" },
        },
        box1: 16500,
        box2: 500,
        box3: 16500,
        box4: 1023,
        box5: 16500,
        box6: 239,
      }),
      usviFact({
        bonaFideResidentAllYear: false,
        paysBalanceWithReturn: true,
        wages: 8000,
        incomeTaxWithheld: 100,
      }),
    ];
    const run = evaluate(lowWageFacts);
    expect(typeof run.value("form-1040", "line.24")).toBe("number");
    expect(run.value("form-1040", "line.27a")).toBeUndefined();
    expect(run.value("form-1040", "line.33")).toBeUndefined();
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.33_tax_after_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.36_tax_allocated_to_usvi")).toBeUndefined();

    // Once the missing EIC answers arrive, Form 8689 resolves cleanly with no cycle.
    const resolved = evaluate([
      ...lowWageFacts,
      extraFact("credits", EIC_KEYS.nonresidentAlien, false),
      extraFact("credits", EIC_KEYS.qualifyingChildOfAnother, false),
      extraFact("credits", EIC_KEYS.mainHomeInUs, true),
      extraFact("credits", EIC_KEYS.claimableAsDependent, false),
      extraFact("credits", EIC_KEYS.deniedInEarlierYear, false),
      extraFact("credits", EIC_KEYS.barredByIrs, false),
    ]);
    expect(typeof resolved.value("form-1040", "line.27a")).toBe("number");
    expect(resolved.value("form-8689", "0.line.32_certain_amounts")).toBe(
      resolved.value("form-1040", "line.27a"),
    );
    expect(typeof resolved.value("form-8689", "0.line.33_tax_after_certain_amounts")).toBe(
      "number",
    );
    expect(typeof resolved.value("form-8689", "0.line.36_tax_allocated_to_usvi")).toBe("number");
  });

  it("8689-F4: lines 32 and 33 wait while ACTC is waiting on an undecided dependent", () => {
    const facts: TaxFactRow[] = [
      ...fainFacts,
      extraFact("dependents", makeDependentFactKey("child-1"), {
        firstName: "Tali",
        lastName: "Kessaly",
        ssn: "400-00-8698",
        relationship: "daughter",
        dateOfBirth: "2018-04-01",
        // monthsLivedWithTaxpayer omitted so dependent.credit is undecided
      }),
    ];
    const run = evaluate(facts);
    expect(typeof run.value("form-1040", "line.24")).toBe("number");
    expect(run.value("form-1040", "line.28")).toBeUndefined();
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.33_tax_after_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.36_tax_allocated_to_usvi")).toBeUndefined();
  });

  it("8689-F4: lines 32 and 33 wait while Form 8863 Part I (AOTC) is waiting", () => {
    // A Form 1098-T with no student fact makes Form 8863 file with totalsWait = true.
    const facts: TaxFactRow[] = [
      ...fainFacts,
      extraFact("education", makeForm1098TFactKey("usf", "fain"), {
        institutionName: "University of South Florida",
        studentName: "Fain Kessaly",
        box1: 4000,
      }),
    ];
    const run = evaluate(facts);
    expect(run.files("form-8863")).toBe(true);
    expect(typeof run.value("form-1040", "line.24")).toBe("number");
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.33_tax_after_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.36_tax_allocated_to_usvi")).toBeUndefined();
  });

  it("8689-F4: lines 32 and 33 wait while Schedule 3 line 13b (section 1341) is waiting", () => {
    const facts: TaxFactRow[] = [
      ...fainFacts,
      extraFact("other", CLAIM_OF_RIGHT_KEYS.repaid, 5000),
      extraFact("other", CLAIM_OF_RIGHT_KEYS.method, "credit"),
    ];
    const run = evaluate(facts);
    expect(typeof run.value("form-1040", "line.24")).toBe("number");
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.33_tax_after_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.36_tax_allocated_to_usvi")).toBeUndefined();
  });

  it("8689-F4: lines 32 and 33 wait while Form 5329 Parts III-IX waits for year-end value", () => {
    const waitingAccounts: TaxFavoredAccountsFactValue = {
      coverdellContributions: 3000,
      // coverdellYearEndValue omitted: Part V tax waits
    };
    const facts: TaxFactRow[] = [
      ...fainFacts,
      extraFact("retirement", makeTaxFavoredAccountsFactKey("taxpayer"), waitingAccounts),
    ];
    const run = evaluate(facts);
    expect(run.files("form-5329")).toBe(true);
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.33_tax_after_certain_amounts")).toBeUndefined();
    expect(run.value("form-8689", "0.line.36_tax_allocated_to_usvi")).toBeUndefined();
  });

  it("8689-F4: lines 32 and 33 wait while Schedule 3 line 13d (deferred section 965) is waiting", () => {
    const form = {
      "form-1040.line.11b": 100000,
      "form-1040.line.24": 5000,
      "schedule-2.0.line.4_self_employment_tax": 1000,
    };
    const info = {
      filingStatus: "single",
      taxpayerSSN: "400-00-8689",
      mustFile: { "schedule-se": { value: false, rule: "test", triggeredByFactKeys: [] } },
      earnedIncomeCredit: {
        qualifyingChildren: 0,
        childrenWithSsn: 0,
        childrenOpen: false,
        openDependentKeys: [],
        selfEmployed: false,
        statutoryEmployee: false,
        nonresidentAlien: false,
        qualifyingChildOfAnother: false,
        mainHomeInUs: false,
        claimableAsDependent: false,
        deniedInEarlierYear: false,
        barredByIrs: false,
      },
      schedule3DeferredSection965Waits: true,
    } as unknown as Info;
    expect(line32Of(form, info)).toBeUndefined();
    expect(line33Of(form, info)).toBeUndefined();
    expect(line32Of(form, { ...info, schedule3DeferredSection965Waits: false })).toBe(1000);
    expect(line33Of(form, { ...info, schedule3DeferredSection965Waits: false })).toBe(4000);
  });

  it("8689-F4: lines 32 and 33 wait while Schedule 8812 waits on Form 4563 or Puerto Rico exclusion", () => {
    const form = {
      "form-1040.line.11b": 40000,
      "form-1040.line.24": 3000,
      "schedule-2.0.line.4_self_employment_tax": 500,
    };
    const baseInfo = {
      filingStatus: "single",
      taxpayerSSN: "400-00-8689",
      childTaxCreditCount: 1,
      mustFile: {
        "schedule-se": { value: false, rule: "test", triggeredByFactKeys: [] },
        "schedule-8812": { value: true, rule: "test", triggeredByFactKeys: [] },
      },
      earnedIncomeCredit: {
        qualifyingChildren: 0,
        childrenWithSsn: 0,
        childrenOpen: false,
        openDependentKeys: [],
        selfEmployed: false,
        statutoryEmployee: false,
        nonresidentAlien: false,
        qualifyingChildOfAnother: false,
        mainHomeInUs: false,
        claimableAsDependent: false,
        deniedInEarlierYear: false,
        barredByIrs: false,
      },
    } as unknown as Info;
    const waitingForPuertoRico = {
      ...baseInfo,
      puertoRicoResidence: { excludedIncome: undefined },
    } as unknown as Info;
    expect(line32Of(form, waitingForPuertoRico)).toBeUndefined();
    expect(line33Of(form, waitingForPuertoRico)).toBeUndefined();

    const waitingFor4563 = {
      ...baseInfo,
      mustFile: {
        ...baseInfo.mustFile,
        "form-4563": { value: true, rule: "test", triggeredByFactKeys: [] },
      },
      missingInputs: { "form-4563": ["american_samoa.exclusion"] },
    } as unknown as Info;
    expect(line32Of(form, waitingFor4563)).toBeUndefined();
    expect(line33Of(form, waitingFor4563)).toBeUndefined();
  });

  it("8689-F2/F4: spouse Form 5329 Parts III-IX wait and gap propagate to lines 32 and 33", () => {
    const form = {
      "form-1040.line.11b": 100000,
      "form-1040.line.24": 5000,
    };
    const blankAccounts = {
      partII: { kind: "blank" },
      partIII: { kind: "blank" },
      partIV: { kind: "blank" },
      partV: { kind: "blank" },
      partVI: { kind: "blank" },
      partVII: { kind: "blank" },
      partVIII: { kind: "blank" },
      partIX: { kind: "blank" },
    } as const;
    const baseInfo = {
      filingStatus: "married_filing_jointly",
      taxpayerSSN: "400-00-8689",
      mustFile: { "schedule-se": { value: false, rule: "test", triggeredByFactKeys: [] } },
      earnedIncomeCredit: {
        qualifyingChildren: 0,
        childrenWithSsn: 0,
        childrenOpen: false,
        openDependentKeys: [],
        selfEmployed: false,
        statutoryEmployee: false,
        nonresidentAlien: false,
        qualifyingChildOfAnother: false,
        mainHomeInUs: false,
        claimableAsDependent: false,
        deniedInEarlierYear: false,
        barredByIrs: false,
      },
    } as unknown as Info;
    const spouseWaits = {
      ...baseInfo,
      form5329Filers: [
        {
          owner: "taxpayer",
          accounts: {
            ...blankAccounts,
            partIX: { kind: "lines", lines: { line55: 300 } },
          },
        },
        {
          owner: "spouse",
          accounts: {
            ...blankAccounts,
            partV: { kind: "waits", keys: ["tax_favored_accounts.spouse"] },
          },
        },
      ],
    } as unknown as Info;
    expect(line32Of(form, spouseWaits)).toBeUndefined();
    expect(line33Of(form, spouseWaits)).toBeUndefined();

    const spouseGap = {
      ...baseInfo,
      form5329Filers: [
        {
          owner: "taxpayer",
          accounts: {
            ...blankAccounts,
            partIX: { kind: "lines", lines: { line55: 300 } },
          },
        },
        {
          owner: "spouse",
          accounts: {
            ...blankAccounts,
            partIII: { kind: "gap", reason: "spouse Part III gap" },
          },
        },
      ],
    } as unknown as Info;
    expect(line32Of(form, spouseGap)).toMatchObject({
      ok: false,
      unsupported: true,
      reason: "spouse Part III gap",
    });
    expect(line33Of(form, spouseGap)).toMatchObject({
      ok: false,
      unsupported: true,
      reason: "spouse Part III gap",
    });
  });
});
