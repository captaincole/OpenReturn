/*
 * Form 540 law audit findings 540-F11 to 540-F14 (docs/law-audit/fixes/540.md):
 * Form 540's Boxes A to C and line 61 send a return to Schedule P (540), and
 * line 61 takes its AMT. Each case is a whole return: the synthetic jarna
 * scenario (a joint return), karede (a child) and alex (a single W-2 filer), changed one answer
 * at a time. Block ids are in ca-540-inst-2025::sec:: unless named.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_CHILD_UNEARNED_INCOME_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CHILD_UNEARNED_INCOME_KEYS,
  INVESTMENT_INTEREST_KEYS,
  makeDividendFactKey,
  makeInstallmentSaleFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type InterestFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import {
  line13FederalAgi,
  line15CaAgiBeforeAdditions,
  line17CaAgi,
} from "../../../../../src/state/ca/540/taxableIncome.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { alexScenario } from "../../../../scenarios/alex/index.js";
import { jarnaScenario } from "../../../../scenarios/synthetic/jarna/index.js";
import { PARENT_RETURN } from "../../../../scenarios/synthetic/karede/facts.js";
import { karedeScenario } from "../../../../scenarios/synthetic/karede/index.js";
import type { Scenario } from "../../../../types.js";

const DESIGN_W2 = makeW2FactKey("fogline-design");

/* A fact row shaped like one of the scenario's own. */
const added = (
  scenario: Scenario,
  key: string,
  value: unknown,
  category = "other",
): TaxFactRow => ({
  ...scenario.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The scenario's facts with `replace` swapped in by key, `add` appended and `drop` removed. */
function factsOf(
  scenario: Scenario,
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
  drop: string[] = [],
): TaxFactRow[] {
  return [
    ...scenario.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const decisionOf = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "t",
  });

function evaluate(scenario: Scenario, facts = scenario.facts, extra: AIDecisionRow[] = []) {
  const decisions = [
    ...scenario.decisions.filter(
      (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
    ),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-law-audit-amt", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const { pendingFacts, pendingDecisions } = pendingInputs(result);
  return {
    files,
    value,
    line: (id: string) => value("form-540", id),
    pending: [...pendingFacts, ...pendingDecisions],
  };
}

const designW2 = jarnaScenario.facts.find((fact) => fact.key === DESIGN_W2)!.value as W2FactValue;
const SAVINGS = "account.harbor-point.interest";
const savings = jarnaScenario.facts.find((fact) => fact.key === SAVINGS)!
  .value as InterestFactValue;

/* Jarna's joint return with Jarna's wages set, as a California-only itemizer. */
const californiaOnlyItemizer = [
  decisionOf(jarnaScenario, "decisions.scope.must_file_schedule_a", true),
];

describe("540-F11: Box B, investment interest expense (box-b::b01)", () => {
  /*
   * $200,000 of joint California AGI ($190,000 of wages, $10,000 of interest),
   * the federal standard deduction, and California itemized deductions of
   * $12,000 of property tax and $5,000 of investment interest ($2,000 paid and
   * a $3,000 California carryover; the AMT carryover is 0). Every other
   * Schedule A answer is 0.
   */
  const zeros = [
    "charitable.carryover",
    "charitable.cash",
    "charitable.noncash",
    INVESTMENT_INTEREST_KEYS.disallowedCarryover,
    INVESTMENT_INTEREST_KEYS.electedQualifiedDividendsAndGain,
    INVESTMENT_INTEREST_KEYS.investmentExpenses,
    "medical.expenses_total",
    CA_MISC_DEDUCTION_KEYS.investmentFees,
    "mortgage.interest_form_1098",
    "state_local_tax.estimated_payments",
    "state_local_tax.personal_property",
    "state_local_tax.prior_year_balance_paid",
  ];
  const facts = factsOf(
    jarnaScenario,
    {
      [DESIGN_W2]: { ...designW2, box1: 152000, box16: 152000 },
      [SAVINGS]: { ...savings, box1: 10000 },
    },
    [
      added(jarnaScenario, "state_local_tax.real_estate", 12000, "state_local_tax"),
      added(jarnaScenario, INVESTMENT_INTEREST_KEYS.expensePaid, 2000),
      added(jarnaScenario, INVESTMENT_INTEREST_KEYS.caDisallowedCarryover, 3000),
      added(jarnaScenario, INVESTMENT_INTEREST_KEYS.caAmtDisallowedCarryover, 0),
      ...zeros.map((key) => added(jarnaScenario, key, 0)),
    ],
  );

  it("files Schedule P (540): line 7 is an adjustment and line 21 is over line 22", () => {
    const run = evaluate(jarnaScenario, facts, californiaOnlyItemizer);
    expect(run.value("form-3526", "0.line.8_investment_interest_deduction")).toBe(5000);
    // Regular FTB 3526 line 8 $5,000 less the AMT one, $2,000 (no AMT carryover).
    expect(run.value("schedule-p", "0.line.7_investment_interest_adjustment")).toBe(3000);
    // $200,000 − $17,000 of deductions + $12,000 of property tax + $3,000.
    expect(run.value("schedule-p", "1.line.21_alternative_minimum_taxable_income")).toBe(198000);
    expect(run.value("schedule-p", "1.line.22_exemption_amount")).toBe(123667);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.pending).toEqual([]);
  });
});

describe("540-F11: Box B, installment sales of certain property (ca-540-sched-p-inst-2025::sec::line-13c-installment-sales::b01)", () => {
  /*
   * Line 13c applies to a payment received this year on a non-dealer
   * disposition after August 16, 1986 and before 1990, or on a sale of
   * qualified small business stock made from 2008 to 2012 whose gain R&TC
   * 18152.5 excluded. The engine does not hold either fact, so the taxpayer
   * states the line (ca_amt.adjustment.installment_sales). Alex sold stock on
   * the installment method in 2010 and received $20,000 this year.
   */
  const sale = (dateSold: string, paymentsThisYear = 20000) =>
    added(
      alexScenario,
      makeInstallmentSaleFactKey("stock"),
      {
        description: "Stock",
        propertyCode: 4,
        dateAcquired: "2003-01-10",
        dateSold,
        use: "capital_asset",
        sellingPriceDeterminable: true,
        sellingPrice: 200000,
        costOrOtherBasis: 100000,
        paymentsThisYear,
        paymentsPriorYears: 100000,
      },
      "capital_gains",
    );
  const installmentSales = CA_AMT_ADJUSTMENT_KEYS.installmentSales;

  it("asks for line 13c, and lines 13, 14, 21 and Form 540 lines 61 and 64 wait", () => {
    const run = evaluate(alexScenario, factsOf(alexScenario, {}, [sale("2010-03-01")]));
    expect(run.pending).toContain(installmentSales);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "0.line.13_other_adjustments_total")).toBeUndefined();
    expect(run.value("schedule-p", "0.line.14_total_adjustments_preferences")).toBeUndefined();
    expect(run.value("schedule-p", "1.line.21_alternative_minimum_taxable_income")).toBeUndefined();
    expect(run.line("line.61_alternative_minimum_tax")).toBeUndefined();
    expect(run.line("line.64_total_tax")).toBeUndefined();
  });

  it("asks for a disposition from August 17, 1986 to 1989 too, not for one before", () => {
    const late1986 = evaluate(alexScenario, factsOf(alexScenario, {}, [sale("1986-08-17")]));
    expect(late1986.pending).toContain(installmentSales);
    const early1986 = evaluate(alexScenario, factsOf(alexScenario, {}, [sale("1986-08-16")]));
    expect(early1986.pending).not.toContain(installmentSales);
  });

  it("prints the stated amount on line 13c and figures on", () => {
    const facts = factsOf(alexScenario, {}, [
      sale("2010-03-01"),
      added(alexScenario, installmentSales, 20000),
    ]);
    const run = evaluate(alexScenario, facts);
    expect(run.pending).not.toContain(installmentSales);
    // Line 21, $73,294 + $5,706 + $20,000, is over the $92,749 exemption: the schedule files.
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "0.line.13c_installment_sales")).toBe(20000);
    expect(run.value("schedule-p", "0.line.13_other_adjustments_total")).toBe(20000);
    expect(run.line("line.64_total_tax")).toBeTypeOf("number");
  });

  it("asks nothing for a sale outside both windows, or with no payment this year", () => {
    expect(evaluate(alexScenario, factsOf(alexScenario, {}, [sale("2015-03-01")])).pending).toEqual(
      [],
    );
    expect(
      evaluate(alexScenario, factsOf(alexScenario, {}, [sale("2010-03-01", 0)])).pending,
    ).toEqual([]);
  });
});

describe("540-F13: a California-only itemizer owes AMT (line-61-alternative-minimum-tax-amt::b01)", () => {
  /*
   * The audit's example: $260,000 of joint California AGI, the federal
   * standard deduction, and $155,000 of investment fees on Schedule CA Part
   * II line 21. Jarna's W-2 rises so that wages and interest total $260,000.
   */
  const facts = factsOf(
    jarnaScenario,
    { [DESIGN_W2]: { ...designW2, box1: 220200, box16: 220200 } },
    [added(jarnaScenario, CA_MISC_DEDUCTION_KEYS.investmentFees, 155000)],
  );

  it("files Schedule P (540) and Form 540 line 61 takes its AMT: $5,861", () => {
    const run = evaluate(jarnaScenario, facts, californiaOnlyItemizer);
    expect(run.line("line.17_ca_agi")).toBe(260000);
    // $155,000 less 2% of $260,000.
    expect(run.line("line.18_deductions")).toBe(149800);
    expect(run.line("line.31_tax_amount")).toBe(3682);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "1.line.21_alternative_minimum_taxable_income")).toBe(260000);
    // 7% × ($260,000 − $123,667) = $9,543, less the regular tax of $3,682.
    expect(run.value("schedule-p", "1.line.24_tentative_minimum_tax")).toBe(9543);
    expect(run.line("line.61_alternative_minimum_tax")).toBe(5861);
  });
});

describe("540-F14: a child under 19 owes AMT (line-61-alternative-minimum-tax-amt::b01)", () => {
  /*
   * The audit's example from karede (17, single, a parent alive, nobody can
   * claim her): no earned income, $50,000 of interest, parents with $0 of
   * taxable income.
   */
  const KAREDE_INTEREST = makeInterestFactKey("american-river-savings");
  const interest = karedeScenario.facts.find((fact) => fact.key === KAREDE_INTEREST)!
    .value as InterestFactValue;
  const facts = factsOf(
    karedeScenario,
    {
      [KAREDE_INTEREST]: { ...interest, box1: 50000 },
      [CHILD_UNEARNED_INCOME_KEYS.parentReturn]: {
        ...PARENT_RETURN,
        taxableIncome: 0,
        tax: 0,
        qualifiedDividends: 0,
        otherChildren: [],
      },
      [CA_CHILD_UNEARNED_INCOME_KEYS.parentCaliforniaReturn]: { taxableIncome: 0, tax: 0 },
    },
    [],
    [makeW2FactKey("delta-lantern-books"), makeDividendFactKey("sierra-foothill-growth")],
  );

  it("limits the exemption to $9,750 plus earned income, files Schedule P and takes $1,625", () => {
    const run = evaluate(karedeScenario, facts);
    expect(run.line("line.19_taxable_income")).toBe(44294);
    expect(run.line("line.31_tax_amount")).toBe(1193);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "1.line.22_exemption_amount")).toBe(9750);
    // 7% × ($50,000 − $9,750) = $2,818, less $1,193.
    expect(run.value("schedule-p", "1.line.24_tentative_minimum_tax")).toBe(2818);
    expect(run.line("line.61_alternative_minimum_tax")).toBe(1625);
  });
});

describe("line 13 waits while Form 1040 line 11b waits (line-13-federal-adjusted-gross-income-agi-...::b01)", () => {
  /*
   * Line 13 is "the amount from federal Form 1040 ... line 11b". A blank line
   * 11b is a wait (or blank behind a gap, which the engine handles on read),
   * never $0 of federal AGI.
   */
  const info = {} as Parameters<typeof line13FederalAgi>[1];
  const formWith = (line11b: number | undefined) =>
    ({ "form-1040.line.11b": line11b }) as unknown as Parameters<typeof line13FederalAgi>[0];

  it("is line 11b when it holds an amount", () => {
    expect(line13FederalAgi(formWith(84000), info)).toBe(84000);
    expect(line13FederalAgi(formWith(0), info)).toBe(0);
  });

  it("is blank, not $0, when line 11b is blank", () => {
    expect(line13FederalAgi(formWith(undefined), info)).toBeUndefined();
  });

  it("makes lines 15 and 17 wait too, not $0 of California AGI", () => {
    const form = {
      "line.13_federal_agi": undefined,
      "line.14_ca_adjustments_subtractions": undefined,
    } as unknown as Parameters<typeof line15CaAgiBeforeAdditions>[0];
    expect(line15CaAgiBeforeAdditions(form, info)).toBeUndefined();
    const line17Form = {
      "line.15_ca_agi_before_additions": undefined,
      "line.16_ca_adjustments_additions": 0,
    } as unknown as Parameters<typeof line17CaAgi>[0];
    expect(line17CaAgi(line17Form, info)).toBeUndefined();
  });
});
