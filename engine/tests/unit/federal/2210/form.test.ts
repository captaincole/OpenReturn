/*
 * Form 2210 on a whole return: who files, what it waits on, its gaps, and
 * Form 1040 lines 26, 35a, 37 and 38. The synthetic bashere and talmanes
 * scenarios are the bases; wren has no Form 2210 facts at all.
 */

import { describe, expect, it } from "vitest";
import {
  ESTIMATED_TAX_KEYS,
  FARMER_ESTIMATED_TAX_KEYS,
  makeAnnualizedPeriodFactKey,
  makeEstimatedTaxPaymentFactKey,
  PRIOR_YEAR_KEYS,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { bashereScenario as bashere } from "../../../scenarios/synthetic/bashere/index.js";
import { talmanesScenario as talmanes } from "../../../scenarios/synthetic/talmanes/index.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";
import type { Scenario } from "../../../types.js";

type Base = Pick<Scenario, "facts" | "decisions" | "taxYear" | "userId">;

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

function factsWith(base: Base, changes: Record<string, unknown>, extra: TaxFactRow[] = []) {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const row = (base: Base, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "estimated_payments",
  key,
  value,
});

const decision = (base: Base, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(base: Base, facts = base.facts, decisions = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-2210-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line1040 = (id: string) => value("form-1040", id);
  return { files, field, value, line1040, missing: form("form-2210")?.missingInputs ?? [] };
}

describe("Form 2210: no facts, nothing changes", () => {
  it("wren: the form does not file, and Form 1040 lines 26 and 38 are blank", () => {
    const result = evaluate(wren);
    expect(result.files("form-2210")).toBe(false);
    expect(result.line1040("line.26")).toBeUndefined();
    expect(result.line1040("line.38")).toBeUndefined();
    expect(isGap(result.field("form-1040", "line.38"))).toBe(false);
  });

  it("estimated payments alone: line 26 holds them, no Form 2210, no penalty line", () => {
    const facts = [
      ...wren.facts,
      row(wren, makeEstimatedTaxPaymentFactKey("q1"), { date: "2025-04-15", amount: 1000.4 }),
      row(wren, ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied, 250),
    ];
    const result = evaluate(wren, facts);
    expect(result.files("form-2210")).toBe(false);
    expect(result.line1040("line.26")).toBe(1250);
    const before = evaluate(wren);
    expect(result.line1040("line.34")).toBe((before.line1040("line.34") as number) + 1250);
  });
});

describe("Form 2210: who files", () => {
  it("bashere files with box C; the explicit decision false takes it off", () => {
    expect(evaluate(bashere).files("form-2210")).toBe(true);
    const off = [...bashere.decisions, decision(bashere, "decisions.scope.must_file_2210", false)];
    const result = evaluate(bashere, bashere.facts, off);
    expect(result.files("form-2210")).toBe(false);
    expect(result.line1040("line.38")).toBeUndefined();
    expect(result.line1040("line.37")).toBe(1891);
  });

  it("no Part II box ends up checked: the form leaves the return", () => {
    const decisions = [...wren.decisions, decision(wren, "decisions.scope.must_file_2210", true)];
    const facts = [
      ...wren.facts,
      row(wren, PRIOR_YEAR_KEYS.federalTax, 1000),
      row(wren, PRIOR_YEAR_KEYS.federalAgi, 60000),
      row(wren, PRIOR_YEAR_KEYS.filedJointReturn, true),
    ];
    expect(evaluate(wren, facts, decisions).files("form-2210")).toBe(false);
  });

  it("a missing prior-year answer keeps the form on the return and asks for it", () => {
    const facts = factsWith(bashere, { [PRIOR_YEAR_KEYS.federalTax]: undefined });
    const result = evaluate(bashere, facts);
    expect(result.files("form-2210")).toBe(true);
    expect(result.missing).toContain(PRIOR_YEAR_KEYS.federalTax);
    expect(result.line1040("line.37")).toBeUndefined();
  });

  it("line 7 under $1,000: the form leaves with no 2024 answer; from $1,000 it waits, and shows why", () => {
    const decisions = [...wren.decisions, decision(wren, "decisions.scope.must_file_2210", true)];
    expect(evaluate(wren, wren.facts, decisions).files("form-2210")).toBe(false);

    const facts = factsWith(bashere, { [PRIOR_YEAR_KEYS.federalTax]: undefined });
    const waiting = evaluate(bashere, facts);
    const line7 = "0.line.7_tax_less_withholding";
    expect(waiting.value("form-2210", line7)).toBe(evaluate(bashere).value("form-2210", line7));
    expect(waiting.value("form-2210", line7)).toBeGreaterThanOrEqual(1000);
    expect(waiting.value("form-2210", "0.line.9_required_annual_payment")).toBeUndefined();
  });

  it("a stated Schedule AI period without the others waits for them", () => {
    const facts = factsWith(bashere, { [makeAnnualizedPeriodFactKey("b")]: undefined });
    const result = evaluate(bashere, facts);
    expect(result.missing).toEqual([makeAnnualizedPeriodFactKey("b")]);
    expect(result.value("form-2210", "0.line.box_c_annualized_income_method")).toBeUndefined();
  });

  it("no 12-month 2024 return: no 2024 tax asked; the no-liability exception is", () => {
    const facts = factsWith(
      bashere,
      { [PRIOR_YEAR_KEYS.federalTax]: undefined, [PRIOR_YEAR_KEYS.federalAgi]: undefined },
      [row(bashere, PRIOR_YEAR_KEYS.noTwelveMonthReturn, true)],
    );
    const result = evaluate(bashere, facts);
    expect(result.files("form-2210")).toBe(true);
    expect(result.missing).toEqual([PRIOR_YEAR_KEYS.noLiabilityFullYearResident]);
    expect(result.line1040("line.38")).toBeUndefined();
  });

  /*
   * Law audit 2210-F2: "You had no tax liability for 2024, you were a U.S.
   * citizen or resident alien for the entire year ..., and your 2024 tax return
   * was (or would have been had you been required to file) for a full 12 months"
   * (irs-2210-inst-2025::sec::exceptions-to-the-penalty::b01; usc-26-2025::sec::s6654::e-2).
   */
  const noReturn = (exception: boolean) =>
    factsWith(
      bashere,
      { [PRIOR_YEAR_KEYS.federalTax]: undefined, [PRIOR_YEAR_KEYS.federalAgi]: undefined },
      [
        row(bashere, PRIOR_YEAR_KEYS.noTwelveMonthReturn, true),
        row(bashere, PRIOR_YEAR_KEYS.noLiabilityFullYearResident, exception),
      ],
    );

  it("no 2024 return and the exception does not apply: line 8 blank, line 9 is line 5", () => {
    const result = evaluate(bashere, noReturn(false));
    expect(result.missing).toEqual([]);
    expect(result.value("form-2210", "0.line.8_prior_year_tax_payment")).toBeUndefined();
    expect(result.value("form-2210", "0.line.9_required_annual_payment")).toBe(9352);
  });

  it("no 2024 return, no 2024 tax liability, a citizen all year: no penalty and no Form 2210", () => {
    const result = evaluate(bashere, noReturn(true));
    expect(result.files("form-2210")).toBe(false);
    expect(result.line1040("line.38")).toBeUndefined();
    expect(result.line1040("line.37")).toBe(1891);
  });
});

describe("Form 2210: gaps", () => {
  it("a payment date that cannot be read makes the form's lines unsupported", () => {
    const key = makeEstimatedTaxPaymentFactKey("2025-09");
    const facts = factsWith(bashere, { [key]: { date: "09/15/2025", amount: 1500 } });
    const result = evaluate(bashere, facts);
    expect(isGap(result.field("form-2210", "0.line.1_tax_after_credits"))).toBe(true);
    expect(isGap(result.field("form-1040", "line.38"))).toBe(true);
    expect(isGap(result.field("form-1040", "line.37"))).toBe(true);
  });

  it("withholding by date that does not add up to line 6 leaves box D unsupported", () => {
    const facts = factsWith(talmanes, {
      "estimated_tax_penalty.withholding_on.2025-12": { date: "2025-12-31", amount: 100 },
    });
    const result = evaluate(talmanes, facts);
    expect(result.value("form-2210", "0.line.6_withholding_taxes")).toBe(56900);
    expect(isGap(result.field("form-2210", "0.line.box_d_withholding_actual_dates"))).toBe(true);
    expect(isGap(result.field("form-1040", "line.35a"))).toBe(true);
  });
});

describe("Form 2210: Form 1040 lines 35a, 37 and 38", () => {
  it("bashere: line 38 is line 19 and line 37 adds it to the tax due", () => {
    const result = evaluate(bashere);
    expect(result.line1040("line.38")).toBe(50);
    expect(result.line1040("line.37")).toBe(1941);
    expect(result.line1040("line.26")).toBe(5900);
  });

  it("talmanes: the penalty comes off the refund (figuring-the-penalty::b01)", () => {
    const result = evaluate(talmanes);
    expect(result.line1040("line.34")).toBe(2256);
    expect(result.line1040("line.38")).toBe(56);
    expect(result.line1040("line.35a")).toBe(2200);
    expect(result.line1040("line.37")).toBeUndefined();
  });

  it("a penalty larger than the overpayment: line 35a is 0, line 37 is line 38 − line 34", () => {
    const payment = makeEstimatedTaxPaymentFactKey("2026-01");
    const facts = factsWith(talmanes, {
      [payment]: { date: "2026-01-15", amount: 19770 },
      [ESTIMATED_TAX_KEYS.waiverAmount]: 1,
    });
    const result = evaluate(talmanes, facts);
    const overpaid = result.line1040("line.34") as number;
    const penalty = result.line1040("line.38") as number;
    expect(penalty).toBeGreaterThan(overpaid);
    expect(result.line1040("line.35a")).toBe(0);
    expect(result.line1040("line.37")).toBe(penalty - overpaid);
  });

  it("box B with no amount waits for it", () => {
    const facts = factsWith(talmanes, { [ESTIMATED_TAX_KEYS.waiverAmount]: undefined });
    const result = evaluate(talmanes, facts);
    expect(result.missing).toEqual([ESTIMATED_TAX_KEYS.waiverAmount]);
    expect(result.line1040("line.35a")).toBeUndefined();
  });
});

/*
 * Law audit 2210-F3: "If you properly made an election under section 1062(a)
 * ..., include here 75 percent of the applicable net tax liability"
 * (irs-2210-inst-2025::sec::line-3::b01). bashere's line 3 is $1,000 (Form 1040
 * line 29); a $4,000 applicable net tax liability adds $3,000.
 */
describe("Form 2210 line 3: a section 1062(a) election (2210-F3)", () => {
  it("line 3 adds 75% of the applicable net tax liability", () => {
    const facts = [
      ...bashere.facts,
      row(bashere, FARMER_ESTIMATED_TAX_KEYS.section1062NetTaxLiability, 4000),
      row(bashere, FARMER_ESTIMATED_TAX_KEYS.section1062IncomeDate, "2025-10-01"),
    ];
    const result = evaluate(bashere, facts);
    expect(result.value("form-2210", "0.line.3_other_payments_refundable_credits")).toBe(4000);
    expect(result.value("form-2210", "0.line.4_current_year_tax")).toBe(7391);
  });
});

/*
 * Law audit 2210-F4: "If an overpayment is generated on your 2024 return from a
 * payment made after April 15, 2025, treat the payment as made on the date of
 * payment" (irs-2210-inst-2025::sec::table-1-estimated-tax-payments::b02).
 * bashere applies a $300 overpayment; paid on August 1, 2025, it leaves
 * column (a) and goes in column (c).
 */
describe("Form 2210: a 2024 overpayment from a payment after April 15, 2025 (2210-F4)", () => {
  const line11 = (result: ReturnType<typeof evaluate>, column: string) =>
    result.value("form-2210", `1.line.11_estimated_tax_paid_withheld_col_${column}`);

  it("counts on the day of the payment, not April 15", () => {
    const before = evaluate(bashere);
    const facts = [
      ...bashere.facts,
      row(bashere, ESTIMATED_TAX_KEYS.priorYearOverpaymentPaidOn, "2025-08-01"),
    ];
    const result = evaluate(bashere, facts);
    expect(line11(result, "a")).toBe((line11(before, "a") as number) - 300);
    expect(line11(result, "c")).toBe((line11(before, "c") as number) + 300);
    expect(result.line1040("line.38") as number).toBeGreaterThan(
      before.line1040("line.38") as number,
    );
  });

  it("a payment on or before April 15 still counts on April 15", () => {
    const facts = [
      ...bashere.facts,
      row(bashere, ESTIMATED_TAX_KEYS.priorYearOverpaymentPaidOn, "2025-03-01"),
    ];
    expect(evaluate(bashere, facts).line1040("line.38")).toBe(50);
  });
});

/*
 * Law audit 2210-F5 on a whole return: bashere files and pays the balance due
 * on March 2, 2026, so the unpaid parts stop then, not on April 15, 2026
 * (irs-2210-inst-2025::sec::line-11::b01).
 */
describe("Form 2210: the return filed and paid before April 15, 2026 (2210-F5)", () => {
  const filedOn = (date: unknown) => [
    ...bashere.facts,
    row(bashere, ESTIMATED_TAX_KEYS.returnFiledAndPaidOn, date),
  ];

  it("the penalty is lower than with April 15", () => {
    const result = evaluate(bashere, filedOn("2026-03-02"));
    expect(result.line1040("line.38") as number).toBeLessThan(50);
    expect(result.missing).toEqual([]);
  });

  it("April 15, 2026 changes nothing", () => {
    expect(evaluate(bashere, filedOn("2026-04-15")).line1040("line.38")).toBe(50);
  });

  it("a date that cannot be read is a gap", () => {
    const result = evaluate(bashere, filedOn("March 2"));
    expect(isGap(result.field("form-1040", "line.38"))).toBe(true);
  });
});

/*
 * Law audit 2210-F17 on a whole return: with Schedule AI periods and a section
 * 1062(a) liability, Cade asks the day the sale's income is included.
 */
describe("Form 2210 Schedule AI: a section 1062(a) sale's date (2210-F17)", () => {
  it("is asked when the liability and the periods are stated", () => {
    const facts = [
      ...bashere.facts,
      row(bashere, FARMER_ESTIMATED_TAX_KEYS.section1062NetTaxLiability, 4000),
    ];
    const waiting = evaluate(bashere, facts);
    expect(waiting.missing).toEqual([FARMER_ESTIMATED_TAX_KEYS.section1062IncomeDate]);
    expect(waiting.line1040("line.38")).toBeUndefined();
    const dated = [
      ...facts,
      row(bashere, FARMER_ESTIMATED_TAX_KEYS.section1062IncomeDate, "2025-10-01"),
    ];
    expect(evaluate(bashere, dated).missing).toEqual([]);
  });
});
