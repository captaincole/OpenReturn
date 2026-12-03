/*
 * FTB 5805 on a whole return: who files, the method, the answers it waits on,
 * the gaps, and Form 540 line 113 with its FTB 5805 box. The jordan scenario
 * (short method) and the synthetic karldin scenario (Part III) are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  CA_ESTIMATED_TAX_PENALTY_KEYS,
  CA_PAYMENT_KEYS,
  PRIOR_YEAR_KEYS,
  makeCaAnnualizedPeriodFactKey,
  makeCaEstimatedTaxPaymentFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { jordanScenario as jordan } from "../../../../scenarios/jordan/index.js";
import { karldinScenario as karldin } from "../../../../scenarios/synthetic/karldin/index.js";
import { ottilieScenario as ottilie } from "../../../../scenarios/synthetic/ottilie/index.js";
import type { Scenario } from "../../../../types.js";

const FORM = "form-5805";
const LINE_113 = "form-540.line.113_underpayment_estimated_tax";
const BOX_113 = "form-540.line.112_ftb_5805_attached";
const KEYS = CA_ESTIMATED_TAX_PENALTY_KEYS;

const row = (base: Scenario, key: string, value: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category: "estimated_payments",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-01T00:00:00Z",
});

/* The base facts with each fact for a key replaced or added (undefined drops it). */
function factsWith(base: Scenario, changes: Record<string, unknown>): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes))
    .concat(
      Object.entries(changes)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => row(base, key, value)),
    );
  return kept;
}

function evaluate(base: Scenario, facts = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  return evaluateScenario({
    filing: { id: "form-5805-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
}

type Evaluated = ReturnType<typeof evaluate>;

const files = (scenario: Evaluated) => {
  const form = scenario.forms.get(FORM);
  return form?.mustFile.ok === true && form.mustFile.value === true;
};

function field(scenario: Evaluated, fieldId: string) {
  const formId = fieldId.split(".")[0]!;
  return scenario.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
}

const value = (scenario: Evaluated, fieldId: string): unknown => {
  const result = field(scenario, fieldId);
  return result?.ok ? result.value : undefined;
};

const isGap = (scenario: Evaluated, fieldId: string) =>
  (field(scenario, fieldId) as { unsupported?: boolean } | undefined)?.unsupported === true;

const pending = (scenario: Evaluated) => pendingInputs(scenario).pendingFacts;

const decision = (base: Scenario, key: string, choice: unknown) =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: choice,
    rationale: "t",
  });

const withDecision = (base: Scenario, key: string, choice: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(base, key, choice),
];

describe("jordan: the short method", () => {
  it("Part I answers No, line 12 is 0, Part III is blank, and line 113's box is checked", () => {
    const scenario = evaluate(jordan);
    expect(value(scenario, "form-5805.0.part1.line_1_waiver_requested")).toBe("no");
    expect(value(scenario, "form-5805.0.part1.line_2_annualized_income_method")).toBe("no");
    expect(value(scenario, "form-5805.0.part1.line_3_uneven_withholding")).toBe("no");
    expect(value(scenario, "form-5805.0.part1.line_4_death_within_two_years")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_12")).toBe(0);
    expect(value(scenario, "form-5805.1.part2.line_13")).toBe(46);
    expect(value(scenario, "form-5805.2.part3.line_9_col_b")).toBeUndefined();
    expect(value(scenario, "form-5805.3.part3.line_19_col_c")).toBeUndefined();
    expect(value(scenario, LINE_113)).toBe(46);
    expect(value(scenario, BOX_113)).toBe(true);
  });

  it("line 12 with the day paid: 907 × 12 days × .00019 = 2", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, { [KEYS.underpaymentPaidOn]: "2026-04-03" }),
    );
    expect(value(scenario, "form-5805.1.part2.line_12")).toBe(2);
    expect(value(scenario, "form-5805.1.part2.line_13")).toBe(44);
    expect(value(scenario, LINE_113)).toBe(44);
  });

  it("540-ES payments on the due dates that cover each installment: no penalty, so no form", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, {
        [CA_PAYMENT_KEYS.estimatedTax]: 1000,
        [makeCaEstimatedTaxPaymentFactKey("april")]: { date: "2025-04-15", amount: 300 },
        [makeCaEstimatedTaxPaymentFactKey("june")]: { date: "2025-06-16", amount: 400 },
        [makeCaEstimatedTaxPaymentFactKey("january")]: { date: "2026-01-15", amount: 300 },
      }),
    );
    expect(files(scenario)).toBe(false);
    expect(value(scenario, LINE_113)).toBeUndefined();
    expect(value(scenario, BOX_113)).toBeUndefined();
  });

  it("540-ES payments on the due dates that leave June short move to Worksheet II", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, {
        [CA_PAYMENT_KEYS.estimatedTax]: 600,
        [makeCaEstimatedTaxPaymentFactKey("april")]: { date: "2025-04-15", amount: 300 },
        [makeCaEstimatedTaxPaymentFactKey("june")]: { date: "2025-06-16", amount: 300 },
      }),
    );
    /*
     * Installments 19,164 / 25,552 / 0 / 19,164; June has 25,517 and is $35
     * short until January 15, 2026 (35 × 15 days × 8% + 35 × 199 days × 7%,
     * ÷ 365 = $1.45), and January is $307 short to April 15, 2026 (307 × 90
     * days × 7% ÷ 365 = $5.30): $6.75, so $7, where the short method gave $15.
     */
    expect(value(scenario, "form-5805.1.part2.line_8")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_10")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_13")).toBe(7);
    expect(value(scenario, LINE_113)).toBe(7);
  });

  it("a payment between due dates moves the penalty to Worksheet II: lines 7 to 12 blank", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, {
        [CA_PAYMENT_KEYS.estimatedTax]: 600,
        [makeCaEstimatedTaxPaymentFactKey("may")]: { date: "2025-05-01", amount: 600 },
      }),
    );
    expect(value(scenario, "form-5805.1.part2.line_7")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_8")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_13")).toBeGreaterThan(0);
  });

  it("the dated 540-ES payments must add up to the total: the form waits", () => {
    const scenario = evaluate(jordan, factsWith(jordan, { [CA_PAYMENT_KEYS.estimatedTax]: 600 }));
    expect(pending(scenario)).toContain(KEYS.paymentOn);
    expect(value(scenario, "form-5805.1.part2.line_13")).toBeUndefined();
    expect(value(scenario, LINE_113)).toBeUndefined();
  });

  it("a date that is not a calendar date is a gap", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, { [KEYS.underpaymentPaidOn]: "April 3, 2026" }),
    );
    expect(isGap(scenario, "form-5805.1.part2.line_13")).toBe(true);
  });
});

describe("karldin: Part III and Worksheet II", () => {
  it("line 13 is Worksheet II's $2,702 less the $150 waived, on line 113 with the box", () => {
    const scenario = evaluate(karldin);
    expect(value(scenario, "form-5805.1.part2.line_13")).toBe(2552);
    expect(value(scenario, LINE_113)).toBe(2552);
    expect(value(scenario, BOX_113)).toBe(true);
  });

  it("no waiver: Part I line 1 is No and line 13 is the whole $2,702", () => {
    const scenario = evaluate(karldin, factsWith(karldin, { [KEYS.waiver]: undefined }));
    expect(value(scenario, "form-5805.0.part1.line_1_waiver_requested")).toBe("no");
    expect(value(scenario, "form-5805.0.part1.line_1_explanation_1")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_13")).toBe(2702);
  });

  it("an explanation longer than the two rows is a gap on the second row", () => {
    const long = { amount: 150, explanation: "word ".repeat(60) };
    const scenario = evaluate(karldin, factsWith(karldin, { [KEYS.waiver]: long }));
    expect(isGap(scenario, "form-5805.0.part1.line_1_explanation_2")).toBe(true);
  });

  it("a missing period waits on its key; Part III stays blank", () => {
    const scenario = evaluate(
      karldin,
      factsWith(karldin, { [makeCaAnnualizedPeriodFactKey("b")]: undefined }),
    );
    expect(pending(scenario)).toContain(makeCaAnnualizedPeriodFactKey("b"));
    expect(value(scenario, "form-5805.2.part3.line_1_col_a")).toBeUndefined();
  });

  it("uneven withholding that does not add up to line 3 is a gap", () => {
    const uneven = { april15: 1, june15: 1, september15: 1, january15: 1 };
    const scenario = evaluate(karldin, factsWith(karldin, { [KEYS.unevenWithholding]: uneven }));
    expect(isGap(scenario, "form-5805.1.part2.line_13")).toBe(true);
  });

  it("filed and paid before February 1: column (d) takes the tax paid with the return", () => {
    const early = evaluate(
      karldin,
      factsWith(karldin, {
        [KEYS.filedAndPaidBeforeFebruary1]: true,
        [KEYS.underpaymentPaidOn]: "2026-01-28",
      }),
    );
    expect(value(early, "form-5805.1.part2.line_13")).toBeLessThan(2552);
    const waits = evaluate(
      karldin,
      factsWith(karldin, {
        [KEYS.filedAndPaidBeforeFebruary1]: true,
        [KEYS.underpaymentPaidOn]: undefined,
      }),
    );
    expect(pending(waits)).toContain(KEYS.underpaymentPaidOn);
  });

  it("with no Form 540 the form's own decision alone makes the lines a gap", () => {
    const decisions = withDecision(karldin, "decisions.scope.must_file_ca_540", false);
    const scenario = evaluate(karldin, karldin.facts, [
      ...decisions,
      decision(karldin, "decisions.scope.must_file_5805", true),
    ]);
    expect(isGap(scenario, "form-5805.1.part2.line_1")).toBe(true);
  });
});

describe("who files", () => {
  it("no prior-year answer and no Part I answer: no FTB 5805, nothing on line 113", () => {
    const scenario = evaluate(ottilie);
    expect(files(scenario)).toBe(false);
    expect(value(scenario, LINE_113)).toBeUndefined();
    expect(value(scenario, BOX_113)).toBeUndefined();
  });

  it("the explicit decision wins", () => {
    const off = evaluate(
      jordan,
      jordan.facts,
      withDecision(jordan, "decisions.scope.must_file_5805", false),
    );
    expect(files(off)).toBe(false);
    expect(value(off, LINE_113)).toBeUndefined();
  });

  it("the 2024 exception: tax less withholding under $500 files no form", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, { [PRIOR_YEAR_KEYS.caWithholding]: 58100 }),
    );
    expect(files(scenario)).toBe(false);
    const zero = evaluate(jordan, factsWith(jordan, { [PRIOR_YEAR_KEYS.caTax]: 0 }));
    expect(files(zero)).toBe(false);
  });

  it("a Part I answer files the form, and it waits on the 2024 tax", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, {
        [PRIOR_YEAR_KEYS.caTax]: undefined,
        [KEYS.waiver]: { amount: 10, explanation: "A flood closed my office." },
      }),
    );
    expect(files(scenario)).toBe(true);
    expect(pending(scenario)).toContain(PRIOR_YEAR_KEYS.caTax);
  });

  it("no 12-month 2024 return: files, line 5 blank, line 6 is line 2", () => {
    const scenario = evaluate(
      jordan,
      factsWith(jordan, {
        [PRIOR_YEAR_KEYS.caTax]: undefined,
        [PRIOR_YEAR_KEYS.caNoTwelveMonthReturn]: true,
      }),
    );
    expect(files(scenario)).toBe(true);
    expect(value(scenario, "form-5805.1.part2.line_5")).toBeUndefined();
    expect(value(scenario, "form-5805.1.part2.line_6")).toBe(63879);
  });

  it("line 4 under $500: no penalty, and the form does not file", () => {
    const scenario = evaluate(jordan, factsWith(jordan, { [PRIOR_YEAR_KEYS.caTax]: 58502 }));
    expect(value(scenario, "form-5805.1.part2.line_4")).toBe(8005);
    const coveredFacts = jordan.facts.map((fact) =>
      fact.key.startsWith("employer.") || fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), box17: 70700 } }
        : fact,
    );
    const covered = evaluate(jordan, coveredFacts);
    expect(files(covered)).toBe(false);
    expect(value(covered, LINE_113)).toBeUndefined();
    /* A Part I answer of Yes keeps it, with line 4 at $277 and lines 5 to 13 blank. */
    const waiver = { amount: 10, explanation: "A flood closed my office." };
    const kept = evaluate(jordan, [...coveredFacts, row(jordan, KEYS.waiver, waiver)]);
    expect(files(kept)).toBe(true);
    expect(value(kept, "form-5805.1.part2.line_4")).toBe(277);
    expect(value(kept, "form-5805.1.part2.line_5")).toBeUndefined();
    expect(value(kept, "form-5805.1.part2.line_13")).toBeUndefined();
  });
});
