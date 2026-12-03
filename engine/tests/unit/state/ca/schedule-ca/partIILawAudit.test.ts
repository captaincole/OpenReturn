/*
 * Schedule CA (540) Part II law audit findings (docs/law-audit/fixes/schedule-ca.md),
 * each on a whole return. The bases: jisao (single, itemizes $35,690), jarna
 * (made single, standard deduction), carter (separate return, standard
 * deduction) and tcb-ca-007 (separate return, itemizes $26,850).
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  MORTGAGE_KEYS,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { caItemizedLine29 } from "../../../../../src/state/ca/schedule-ca/itemizedWorksheet.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { carterScenario } from "../../../../scenarios/carter/index.js";
import { jarnaScenario } from "../../../../scenarios/synthetic/jarna/index.js";
import { jisaoScenario } from "../../../../scenarios/synthetic/jisao/index.js";
import { tcbCa007Scenario } from "../../../../scenarios/tcb-ca-007/index.js";
import type { Scenario } from "../../../../types.js";

const LINE_29 = "schedule-ca.5.page2.total_itemized_29";
const LINE_30 = "schedule-ca.5.page2.total_itemized_30_standard_or_itemized";
const FORM_540_LINE_18 = "form-540.line.18_deductions";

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
    filing: { id: "schedule-ca-part-ii-law-audit", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get(id.split(".")[0]!)?.fields.find((each) => each.fieldId === id)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const behindGap = (id: string) =>
    (field(id) as { behindGap?: { fieldId: string } } | undefined)?.behindGap?.fieldId;
  const pending = pendingInputs(result);
  return { value, behindGap, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

describe("schedule-ca-F39: Part II waits while federal Schedule A waits", () => {
  // jisao's $16,200 mortgage on a $1,000,000 loan from 2018: Schedule A waits for the Pub. 936 worksheet.
  const overLimit = () =>
    evaluate(
      jisaoScenario,
      factsOf(jisaoScenario, { [MORTGAGE_KEYS.outstandingPrincipalForm1098]: 1_000_000 }),
    );

  it("jisao as filed: line 30 and Form 540 line 18 are $35,690", () => {
    const run = evaluate(jisaoScenario);
    expect(run.value(LINE_30)).toBe(35_690);
    expect(run.value(FORM_540_LINE_18)).toBe(35_690);
  });

  it("the mortgage over the limit: Schedule A line 17 waits, and so do lines 17 to 30 and Form 540 line 18", () => {
    const run = overLimit();
    expect(run.value("schedule-a.0.line.17_total_itemized_deductions")).toBeUndefined();
    expect(run.value("schedule-ca.5.page2.total_itemized_17_federal")).toBeUndefined();
    expect(run.value("schedule-ca.5.page2.total_itemized_18_combined")).toBeUndefined();
    expect(run.value("schedule-ca.5.page2.total_itemized_26")).toBeUndefined();
    expect(run.value("schedule-ca.5.page2.total_itemized_28")).toBeUndefined();
    expect(run.value(LINE_29)).toBeUndefined();
    expect(run.value(LINE_30)).toBeUndefined();
    expect(run.value(FORM_540_LINE_18)).toBeUndefined();
    expect(run.value("form-540.line.19_taxable_income")).toBeUndefined();
  });
});

describe("schedule-ca-F47: a separate return whose spouse itemizes takes line 29 on line 30", () => {
  const ITEMIZES = CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes;

  it("carter, with no itemized deductions: line 30 is $0, not $5,706, as Form 540 line 18", () => {
    expect(evaluate(carterScenario).value(LINE_30)).toBe(5_706);
    const run = evaluate(carterScenario, factsOf(carterScenario, { [ITEMIZES]: true }));
    expect(run.value(LINE_30)).toBe(0);
    expect(run.value(FORM_540_LINE_18)).toBe(0);
  });

  it("tcb-ca-007 itemizes $26,850 either way", () => {
    const run = evaluate(tcbCa007Scenario, factsOf(tcbCa007Scenario, { [ITEMIZES]: true }));
    expect(run.value(LINE_30)).toBe(26_850);
    expect(run.value(FORM_540_LINE_18)).toBe(26_850);
  });
});

/* jarna as a single filer someone can claim as a dependent, with one W-2 of `wages`. */
function claimableSingle(wages: number) {
  const DESIGN_W2 = makeW2FactKey("fogline-design");
  const w2 = jarnaScenario.facts.find((fact) => fact.key === DESIGN_W2)!.value as W2FactValue;
  const facts = factsOf(
    jarnaScenario,
    {
      [DESIGN_W2]: { ...w2, box1: wages, box3: wages, box5: wages, box16: wages, box17: 0 },
      [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: true,
    },
    [],
    [makeW2FactKey("bayline-transit"), CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, CA_RENTERS_CREDIT_KEY],
  );
  return evaluate(jarnaScenario, facts, [
    decisionOf(jarnaScenario, "decisions.scope.filing_status", "single"),
  ]);
}

describe("schedule-ca-F49: line 30 of a filer someone can claim uses the worksheet for dependents", () => {
  it("no earned income: line 30 is $1,350, not $5,706, as Form 540 line 18", () => {
    const run = claimableSingle(0);
    expect(run.value(LINE_30)).toBe(1_350);
    expect(run.value(FORM_540_LINE_18)).toBe(1_350);
  });

  it("$18,000 of wages: the chart's $5,706 caps the worksheet's $18,450", () => {
    const run = claimableSingle(18_000);
    expect(run.value(LINE_30)).toBe(5_706);
    expect(run.value(FORM_540_LINE_18)).toBe(5_706);
  });

  it("an itemizer keeps line 29 when it is larger: jisao someone can claim, $35,690", () => {
    const facts = factsOf(jisaoScenario, {}, [
      added(jisaoScenario, CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true),
    ]);
    const run = evaluate(jisaoScenario, facts);
    expect(run.value(LINE_30)).toBe(35_690);
    expect(run.value(FORM_540_LINE_18)).toBe(35_690);
  });
});

describe("schedule-ca-F48: the worksheet takes the gambling losses on Schedule A line 16", () => {
  it("$300,000 of AGI, line 28 $45,000 with $5,000 of gambling losses: line 29 is $42,132", () => {
    // Worksheet line 3 $40,000, line 4 $32,000; line 7 $47,797, line 8 $2,868; line 9 $2,868.
    const line29 = caItemizedLine29({
      line28: 45_000,
      federalAgi: 300_000,
      filingStatus: "single",
      scheduleALine4: undefined,
      scheduleALine9: undefined,
      scheduleALine15: undefined,
      scheduleALine16: 5_000,
      gamblingLossesOnLine16: 5_000,
    });
    expect(line29).toBe(42_132);
  });
});

describe("schedule-ca-F50: line 21 takes the other expenses to produce income", () => {
  const withOther = (amount: number) =>
    evaluate(
      jisaoScenario,
      factsOf(jisaoScenario, {}, [
        added(jisaoScenario, CA_MISC_DEDUCTION_KEYS.otherExpenses, amount),
      ]),
    );

  it("jisao as filed: line 21 is the $1,200 of investment fees", () => {
    const run = evaluate(jisaoScenario);
    expect(run.value("schedule-ca.5.page2.job_expenses_21_amount")).toBe(1_200);
    expect(run.value("schedule-ca.5.page2.job_expenses_21_type")).toBe("Investment fees");
  });

  it("$1,000 of legal fees to collect taxable income: line 21 $2,200, line 25 $1,789, line 30 $36,690", () => {
    const run = withOther(1_000);
    expect(run.value("schedule-ca.5.page2.job_expenses_21_amount")).toBe(2_200);
    expect(run.value("schedule-ca.5.page2.job_expenses_21_type")).toBe(
      "Investment fees; other expenses to produce income",
    );
    expect(run.value("schedule-ca.5.page2.job_expenses_25_net")).toBe(1_789);
    expect(run.value(LINE_30)).toBe(36_690);
    expect(run.value(FORM_540_LINE_18)).toBe(36_690);
  });
});
