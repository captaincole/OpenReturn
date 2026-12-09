/*
 * Law audit Class 1 findings on FTB 5805F (docs/law-audit/forms/5805f.md):
 * - 5805f-F1: line 1 includes IRC Section 453A interest from Form 540 line 63
 * - 5805f-F2: line 11 includes Schedule K-1 (541)/(100S) estimated tax and waits when unanswered
 * - 5805f-F3: line 1 waits while Schedule P AMT or FTB 5870A BHST waits (and propagates BHST gap)
 * - 5805f-F4: amended return (Schedule X) is unsupported
 * - 5805f-F5: Exception 4 zero-2024-liability flag asked when ca_no_twelve_month_return is true
 * - 5805f-F6: blank waiver explanation is rejected by isCaFarmerWaiver and waits in missingInputs/stageOf
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_TAX_KEYS,
  CA_FARMER_ESTIMATED_TAX_KEYS,
  CA_PAYMENT_KEYS,
  isCaEstimatedTaxWaiver,
  isCaFarmerWaiver,
  K1_CATEGORY,
  makeFarmFactKey,
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeTrustK1FactKey,
  PRIOR_YEAR_KEYS,
  type FarmFactValue,
  type TrustK1FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { form5805FBindings } from "../../../../../src/state/ca/5805f/bindings.js";
import type {
  Form5805FAnswers,
  Form5805FFilingInfo,
} from "../../../../../src/state/ca/5805f/filingInfo.js";
import { form5805FLines } from "../../../../../src/state/ca/5805f/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { zerahScenario as base } from "../../../../scenarios/synthetic/zerah/index.js";

const FORM = "form-5805f";
const LINE_113 = "form-540.line.113_underpayment_estimated_tax";
const BOX_113 = "form-540.line.112_ftb_5805f_attached";

/* Same clean zerah base as form.test.ts (depreciation moved to repairs so CA tax has no gap). */
const FARM_KEY = makeFarmFactKey("garden-highway-orchard");
const baseFacts: TaxFactRow[] = base.facts.map((fact) => {
  if (fact.key !== FARM_KEY) return fact;
  const farm = fact.value as FarmFactValue;
  const { depreciation, ...otherExpenses } = farm.expenses ?? {};
  const repairs = (otherExpenses.repairs ?? 0) + (depreciation ?? 0);
  return { ...fact, value: { ...farm, expenses: { ...otherExpenses, repairs } } };
});

const factRow = (key: string, value: unknown, category = "estimated_payments"): TaxFactRow => ({
  id: `f-audit-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-07T00:00:00Z",
});

function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const existing = baseFacts
    .filter((fact) => !(fact.key in changes))
    .concat(
      Object.entries(changes)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => factRow(key, value)),
    );
  return [...existing, ...extra];
}

function decisionsWith(changes: Record<string, unknown>): AIDecisionRow[] {
  return [
    ...base.decisions.filter((row) => !(row.decisionKey in changes)),
    ...Object.entries(changes).map(([key, choice]) =>
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key,
        decision: choice,
        rationale: "test",
      }),
    ),
  ];
}

function evaluate(facts: TaxFactRow[] = baseFacts, decisions: AIDecisionRow[] = base.decisions) {
  return evaluateScenario({
    filing: { id: "form-5805f-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
}

type Evaluated = ReturnType<typeof evaluate>;

function fieldResult(scenario: Evaluated, fieldId: string) {
  const formId = fieldId.split(".")[0]!;
  return scenario.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
}

function value(scenario: Evaluated, fieldId: string): unknown {
  const result = fieldResult(scenario, fieldId);
  return result?.ok ? result.value : undefined;
}

function isGap(scenario: Evaluated, fieldId: string): boolean {
  return (
    (fieldResult(scenario, fieldId) as { unsupported?: boolean } | undefined)?.unsupported === true
  );
}

const pending = (scenario: Evaluated) => pendingInputs(scenario).pendingFacts;

const baseAnswers: Form5805FAnswers = {
  files540: true,
  separateReturn: false,
  priorYear: { taxLessLumpSum: 50000, withholding: 0 },
  priorYearWithholdingWaits: false,
  paymentsByDueDate: 0,
  filedAndPaidByMarch2: false,
  waiverWaits: false,
};

function directInfo(more: Record<string, unknown> = {}): Form5805FFilingInfo {
  return {
    mustFile: { [FORM]: { value: true } },
    form5805F: baseAnswers,
    ...more,
  } as unknown as Form5805FFilingInfo;
}

const form540Lines = (lines: Record<string, number | undefined>) =>
  Object.fromEntries(
    Object.entries(lines).map(([line, amount]) => [
      line.includes(".") ? line : `form-540.line.${line}`,
      amount,
    ]),
  ) as never;

describe("5805f-F1: line 1 includes IRC Section 453A interest from Form 540 line 63", () => {
  it("dollar example: $10,000 regular tax + $8,610 section 453A interest -> line 1 $18,610, line 4 $12,407, line 15 $214", () => {
    const bindings = form5805FBindings();
    const form = form540Lines({ "17_ca_agi": 100000, "48_tax_after_credits": 10000 });
    const info = directInfo({
      form540OtherTaxes: {
        deferredTaxObligations: [
          {
            description: "Orchard installment sale",
            unrecognizedGain: 6_000_000,
            gainKind: "long_term_capital_gain",
            yearOfSaleFaceAmount: 6_000_000,
          },
        ],
      },
    });
    expect(bindings["0.line.1_current_year_tax_after_credits"]!(form, info)).toBe(18610);
    expect(bindings["0.line.4_two_thirds_of_current_year_tax"]!(form, info)).toBe(12407);
    expect(bindings["0.line.15_penalty"]!(form, info)).toBe(214);
  });

  it("full return: adding a section 453A obligation increases Form 540 line 63 and FTB 5805F line 1 by $8,610", () => {
    const without = evaluate();
    const with453A = evaluate(
      factsWith({}, [
        factRow(
          ADDITIONAL_TAX_KEYS.deferredTaxObligations,
          [
            {
              description: "Orchard installment sale",
              unrecognizedGain: 6_000_000,
              gainKind: "long_term_capital_gain",
              yearOfSaleFaceAmount: 6_000_000,
            },
          ],
          "other",
        ),
      ]),
    );
    const baseLine1 = value(without, `${FORM}.0.line.1_current_year_tax_after_credits`) as number;
    expect(value(with453A, "form-540.line.63_other_taxes_credit_recapture")).toBe(8610);
    expect(value(with453A, `${FORM}.0.line.1_current_year_tax_after_credits`)).toBe(
      baseLine1 + 8610,
    );
  });
});

describe("5805f-F2: line 11 includes K-1 (541)/(100S) estimated tax and waits when unanswered", () => {
  it("dollar example: $10,000 K-1 estimated tax on $15,000 required payment cuts line 12 to $5,000 and line 15 to $86", () => {
    const withK1 = form5805FLines({
      taxAfterCredits: 22500,
      alternativeMinimumTax: 0,
      behavioralHealthTax: 0,
      installmentSaleInterest: 0,
      withholding: 0,
      separateReturn: false,
      caAgi: 200000,
      priorYear: { taxLessLumpSum: 15000, withholding: 0 },
      paymentsByDueDate: 10000,
      filedAndPaidByMarch2: false,
    });
    expect(withK1.line10).toBe(15000);
    expect(withK1.line11).toBe(10000);
    expect(withK1.line12).toBe(5000);
    expect(withK1.penalty?.line15).toBe(86);

    const scenario = evaluate(
      factsWith({
        [CA_PAYMENT_KEYS.estimatedTax]: undefined,
        [CA_FARMER_ESTIMATED_TAX_KEYS.estimatedTaxByJanuary15]: undefined,
        [CA_PAYMENT_KEYS.priorYearOverpaymentApplied]: undefined,
        [CA_FARMER_ESTIMATED_TAX_KEYS.waiver]: undefined,
        [CA_FARMER_ESTIMATED_TAX_KEYS.underpaymentPaidOn]: undefined,
        [CA_PAYMENT_KEYS.k1EstimatedTax]: 2000,
      }),
    );
    const line5 = value(scenario, `${FORM}.0.line.5_current_year_withholding`) as number;
    expect(value(scenario, `${FORM}.0.line.11_withholding_and_estimated_payments`)).toBe(
      line5 + 2000,
    );
  });

  it("when a Form 1041 K-1 is present and ca_payments.k1_estimated_tax is missing, line 11 waits and asks for it", () => {
    const trustK1: TrustK1FactValue = {
      form: "1041",
      entityName: "Family Trust",
      entityEin: "94-1234567",
      finalK1: false,
      amendedK1: false,
      isEstate: false,
      boxes: [],
    };
    const k1Facts = [
      factRow(makeTrustK1FactKey("family-trust"), trustK1, K1_CATEGORY),
      factRow(makeK1HoldingFactKey("family-trust"), { owner: "taxpayer" }, K1_CATEGORY),
    ];
    const waiting = evaluate(
      factsWith(
        {
          [CA_PAYMENT_KEYS.estimatedTax]: undefined,
          [CA_FARMER_ESTIMATED_TAX_KEYS.estimatedTaxByJanuary15]: undefined,
        },
        k1Facts,
      ),
    );
    expect(pending(waiting)).toContain(CA_PAYMENT_KEYS.k1EstimatedTax);
    expect(pending(waiting)).not.toContain(CA_FARMER_ESTIMATED_TAX_KEYS.estimatedTaxByJanuary15);
    expect(value(waiting, `${FORM}.0.line.11_withholding_and_estimated_payments`)).toBeUndefined();
    expect(value(waiting, `${FORM}.0.line.15_penalty`)).toBeUndefined();

    const answered = evaluate(
      factsWith(
        {
          [CA_PAYMENT_KEYS.estimatedTax]: undefined,
          [CA_FARMER_ESTIMATED_TAX_KEYS.estimatedTaxByJanuary15]: undefined,
          [CA_PAYMENT_KEYS.k1EstimatedTax]: 0,
        },
        k1Facts,
      ),
    );
    expect(pending(answered)).not.toContain(CA_PAYMENT_KEYS.k1EstimatedTax);
    expect(value(answered, `${FORM}.0.line.11_withholding_and_estimated_payments`)).toBe(1300);
  });

  it("when a Form 1120-S K-1 is present and ca_payments.k1_estimated_tax is missing, line 11 waits too", () => {
    const k1 = factRow(
      makeSCorporationK1FactKey("valley-packing"),
      {
        form: "1120-S",
        entityName: "Valley Packing Inc",
        entityEin: "94-7654321",
        finalK1: false,
        amendedK1: false,
        boxes: [],
      },
      K1_CATEGORY,
    );
    const holding = factRow(
      makeK1HoldingFactKey("valley-packing"),
      { owner: "taxpayer" },
      K1_CATEGORY,
    );
    const waiting = evaluate(factsWith({}, [k1, holding]));
    expect(pending(waiting)).toContain(CA_PAYMENT_KEYS.k1EstimatedTax);
    expect(value(waiting, `${FORM}.0.line.11_withholding_and_estimated_payments`)).toBeUndefined();
  });
});

describe("5805f-F3: line 1 waits while Schedule P AMT or FTB 5870A BHST waits (and propagates BHST gap)", () => {
  it("Schedule P files with adjusted AMT still undefined: line 1 and line 15 wait instead of using $0", () => {
    const bindings = form5805FBindings();
    const formWaiting = form540Lines({ "17_ca_agi": 100000, "48_tax_after_credits": 10000 });
    const info = directInfo({
      mustFile: { [FORM]: { value: true }, "schedule-p": { value: true } },
    });
    expect(bindings["0.line.1_current_year_tax_after_credits"]!(formWaiting, info)).toBeUndefined();
    expect(bindings["0.line.15_penalty"]!(formWaiting, info)).toBeUndefined();

    const formReady = form540Lines({
      "17_ca_agi": 100000,
      "48_tax_after_credits": 10000,
      "61_alternative_minimum_tax": 6000,
      "schedule-p.3.part3.25_adjusted_amt_col_c": 6000,
    });
    expect(bindings["0.line.1_current_year_tax_after_credits"]!(formReady, info)).toBe(16000);
    expect(bindings["0.line.15_penalty"]!(formReady, info)).toBe(184);
  });

  it("FTB 5870A files with BHST waiting or a gap: line 1 and line 15 wait or propagate the gap", () => {
    const bindings = form5805FBindings();
    const form = form540Lines({ "17_ca_agi": 100000, "48_tax_after_credits": 10000 });
    const trustInfo = (carried: unknown) =>
      directInfo({
        mustFile: { [FORM]: { value: true }, "form-5870a": { value: true } },
        form5870ABehavioralHealthTax: carried,
      });

    expect(
      bindings["0.line.1_current_year_tax_after_credits"]!(form, trustInfo("waits")),
    ).toBeUndefined();
    expect(bindings["0.line.15_penalty"]!(form, trustInfo("waits"))).toBeUndefined();

    expect(
      bindings["0.line.1_current_year_tax_after_credits"]!(form, trustInfo({ gap: "two trusts" })),
    ).toMatchObject({ unsupported: true, reason: "two trusts" });
    expect(bindings["0.line.15_penalty"]!(form, trustInfo({ gap: "two trusts" }))).toMatchObject({
      unsupported: true,
      reason: "two trusts",
    });

    expect(
      bindings["0.line.1_current_year_tax_after_credits"]!(form, trustInfo({ amount: 0 })),
    ).toBe(10000);
  });
});

describe("5805f-F4: amended return (Schedule X) is unsupported", () => {
  it("when Schedule X files, FTB 5805F lines are unsupported and Form 540 line 113 commits no penalty", () => {
    const scenario = evaluate(
      baseFacts,
      decisionsWith({ "decisions.scope.must_file_schedule_x": true }),
    );
    expect(isGap(scenario, `${FORM}.0.line.1_current_year_tax_after_credits`)).toBe(true);
    expect(isGap(scenario, `${FORM}.0.line.15_penalty`)).toBe(true);
    expect(value(scenario, LINE_113)).toBeUndefined();
  });
});

describe("5805f-F5: zero-2024-tax-liability Exception 4 when ca_no_twelve_month_return is true", () => {
  it("waits on prior_year.ca_no_liability_full_year before computing Part II", () => {
    const scenario = evaluate(
      factsWith({
        [PRIOR_YEAR_KEYS.caTax]: undefined,
        [PRIOR_YEAR_KEYS.caNoTwelveMonthReturn]: true,
      }),
    );
    expect(pending(scenario)).toContain(PRIOR_YEAR_KEYS.caNoLiabilityFullYear);
    expect(pending(scenario)).not.toContain(PRIOR_YEAR_KEYS.caTax);
    expect(value(scenario, `${FORM}.0.line.10_required_annual_payment`)).toBe(7267);
    expect(value(scenario, `${FORM}.0.line.15_penalty`)).toBeUndefined();
    expect(value(scenario, LINE_113)).toBeUndefined();
  });

  it("when ca_no_liability_full_year is true, Exception 4 waives Part II and Form 540 line 113", () => {
    const scenario = evaluate(
      factsWith({
        [PRIOR_YEAR_KEYS.caTax]: undefined,
        [PRIOR_YEAR_KEYS.caNoTwelveMonthReturn]: true,
        [PRIOR_YEAR_KEYS.caNoLiabilityFullYear]: true,
      }),
    );
    expect(pending(scenario)).not.toContain(PRIOR_YEAR_KEYS.caNoLiabilityFullYear);
    expect(value(scenario, `${FORM}.0.line.7_prior_year_tax_after_credits`)).toBeUndefined();
    expect(value(scenario, `${FORM}.0.line.10_required_annual_payment`)).toBe(7267);
    expect(value(scenario, `${FORM}.0.line.15_penalty`)).toBeUndefined();
    expect(value(scenario, LINE_113)).toBeUndefined();
    expect(value(scenario, BOX_113)).toBe(true);
  });

  it("when ca_no_liability_full_year is false, Part II computes the penalty from line 4", () => {
    const scenario = evaluate(
      factsWith({
        [PRIOR_YEAR_KEYS.caTax]: undefined,
        [PRIOR_YEAR_KEYS.caNoTwelveMonthReturn]: true,
        [PRIOR_YEAR_KEYS.caNoLiabilityFullYear]: false,
      }),
    );
    expect(pending(scenario)).not.toContain(PRIOR_YEAR_KEYS.caNoLiabilityFullYear);
    expect(value(scenario, `${FORM}.0.line.10_required_annual_payment`)).toBe(7267);
    expect(value(scenario, `${FORM}.0.line.15_penalty`)).toBe(62);
    expect(value(scenario, LINE_113)).toBe(42);
  });

  it("dollar example in lines.ts: $6,000 tax with $0 paid and Exception 4 owes $0 instead of $69", () => {
    const baseInput = {
      taxAfterCredits: 6000,
      alternativeMinimumTax: 0,
      behavioralHealthTax: 0,
      installmentSaleInterest: 0,
      withholding: 0,
      separateReturn: false,
      caAgi: 100000,
      priorYear: undefined,
      paymentsByDueDate: 0,
      filedAndPaidByMarch2: false,
    };
    expect(form5805FLines(baseInput).penalty?.line15).toBe(69);
    const waived = form5805FLines({
      ...baseInput,
      noPriorYearTaxLiability: true,
    });
    expect(waived.penalty).toBeUndefined();
    expect(waived.noPenalty).toBe("no_prior_year_tax_liability");
  });
});

describe("5805f-F6: waiver requires a non-blank explanation", () => {
  it("isCaFarmerWaiver and isCaEstimatedTaxWaiver reject empty or whitespace explanations", () => {
    expect(isCaFarmerWaiver({ amount: 173, explanation: "" })).toBe(false);
    expect(isCaFarmerWaiver({ amount: 173, explanation: "   \t\n " })).toBe(false);
    expect(isCaEstimatedTaxWaiver({ amount: 173, explanation: "" })).toBe(false);
    expect(
      isCaFarmerWaiver({ amount: 173, explanation: "Flooding closed the orchard road." }),
    ).toBe(true);
  });

  it("a waiver with an empty or whitespace explanation waits on ca_farmer_estimated_tax.waiver", () => {
    for (const explanation of ["", "   "]) {
      const scenario = evaluate(
        factsWith({ [CA_FARMER_ESTIMATED_TAX_KEYS.waiver]: { amount: 62, explanation } }),
      );
      expect(pending(scenario)).toContain(CA_FARMER_ESTIMATED_TAX_KEYS.waiver);
      expect(value(scenario, `${FORM}.0.line.12_underpayment`)).toBe(3967);
      expect(value(scenario, `${FORM}.0.line.15_penalty`)).toBeUndefined();
      expect(value(scenario, `${FORM}.0.line.16_waiver_request_checkbox`)).toBeUndefined();
      expect(value(scenario, `${FORM}.0.line.16_waiver_amount`)).toBeUndefined();
      expect(value(scenario, LINE_113)).toBeUndefined();
    }
  });
});
