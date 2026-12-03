/*
 * Law audit findings schedule-d-ca-F1 to F5 on the rosalind facts (a $2,500
 * California carryover that the federal return lacks, so the schedule files).
 * Sources: ca-540-sched-d-face-2025 (lines 2, 4, 10, 12a, 12b);
 * ca-540-sched-d-inst-2025::sec::line-1::b05 (qualified opportunity funds);
 * ca-rtc-2025::sec::s18151::text, s18031.5::b, s17024.5::b-8;
 * ca-3803-inst-2025::sec::line-6::b01; ftb-pub-1001-2025::sec::capital-gains-or-losses::b04.
 */

import { describe, expect, it } from "vitest";
import {
  CA_CAPITAL_LOSS_CARRYOVER_KEY,
  makeCaliforniaBasisFactKey,
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  makeQofInvestmentFactKey,
  makeSection1256StatementFactKey,
  makeTradeFactKey,
  qofPeriodStartKeyOf,
  type QofInvestmentFactValue,
  type TradeFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { CHILD_CAPITAL_GAIN_GAP } from "../../../../../src/state/ca/schedule-ca/childIncome.js";
import { scheduleDCaFigures } from "../../../../../src/state/ca/schedule-d-ca/lines.js";
import { SECTION_1256_ROW } from "../../../../../src/state/ca/schedule-d-ca/otherSources.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { rosalindScenario as base } from "../../../../scenarios/synthetic/rosalind/index.js";

const withoutCarryover = base.facts.filter((fact) => fact.key !== CA_CAPITAL_LOSS_CARRYOVER_KEY);
const noSales = base.facts.filter(
  (fact) => !fact.key.includes(".trades.") && !fact.key.endsWith(".dividends"),
);

const factOf = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0],
  id: `f-${key}`,
  category,
  key,
  value,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = [], drop: string[] = []) {
  const kept = base.decisions.filter((each) => !drop.includes(each.decisionKey));
  const result = evaluateScenario({
    filing: { id: "schedule-d-ca-audit", taxYear: base.taxYear },
    facts,
    decisions: [...kept, ...decisions],
    authEmail: null,
  });
  const line = (formId: string, fieldId: string) => {
    const form = result.forms.get(formId);
    if (form?.mustFile.ok && form.mustFile.value === false) return "not filed";
    const field = form?.fields.find((each) => each.fieldId === `${formId}.${fieldId}`);
    if (!field) return "missing";
    if (field.result.ok) return field.result.value;
    return field.result.unsupported ? `unsupported: ${field.result.reason}` : undefined;
  };
  return { line, pending: () => pendingInputs(result).pendingFacts };
}

describe("schedule-d-ca-F1: line 2 takes the California Schedules K-1 (already fixed)", () => {
  it("a $10,000 K-1 gain and a $4,000 California sale gain make line 11 $14,000", () => {
    const figures = scheduleDCaFigures({
      sales: [{ description: "Stock", salesPrice: 9000, basis: 5000, adjusted: false }],
      capitalGainDistributions: undefined,
      californiaCarryover: undefined,
      californiaCarryoverMissing: false,
      filingStatus: "single",
      passThroughGain: 10000,
    });
    expect(figures.line2Gain).toBe(10000);
    expect(figures.line4).toBe(14000);
    expect(figures.line11).toBe(14000);
  });
});

describe("schedule-d-ca-F2 and F4: a child's capital gain on Form 8814", () => {
  // Fred's $610 of capital gain distributions: Form 8814 line 10 sends $22 to Form 1040 line 7a, with no federal Schedule D.
  const child = [
    factOf("dependents", makeDependentFactKey("fred"), {
      firstName: "Fred",
      lastName: "Doe",
      relationship: "Son",
      ssn: "900111234",
      dob: "06/15/2019",
      monthsLivedWithYou: 12,
    }),
    // Rosalind is single: the Form 8814 parent test asks whether Fred's other parent lived with her.
    factOf("dependents", makeChildInvestmentIncomeFactKey("fred"), {
      ordinaryDividends: 2190,
      qualifiedDividends: 2190,
      capitalGainDistributions: 610,
      estimatedTaxPaid: false,
      hadOtherIncome: false,
      otherParentLivedWithYou: false,
    }),
  ];

  it("line 10 is Form 1040 line 7a, $22, not $0, and lines 12a and 12b name the gap", () => {
    // No federal Schedule D: the child's gain goes straight to line 7a (form8814Lines.ts).
    const run = evaluate(
      [...noSales, ...child],
      [decision("decisions.scope.must_file_8814", true)],
      ["decisions.scope.has_reportable_sales"],
    );
    expect(run.line("schedule-d", "0.header.taxpayer_name")).toBe("not filed");
    expect(run.line("form-1040", "line.7a")).toBe(22);
    expect(run.line("schedule-d-ca", "3.line.10")).toBe(22);
    expect(run.line("schedule-d-ca", "3.line.12a")).toBe(`unsupported: ${CHILD_CAPITAL_GAIN_GAP}`);
  });
});

describe("schedule-d-ca-F3: a qualified opportunity fund", () => {
  const QOF_KEY = makeQofInvestmentFactKey("harbor");
  const qof = (value: Partial<QofInvestmentFactValue>) =>
    factOf("capital_gains", QOF_KEY, {
      qofEin: "00-0000001",
      dateAcquired: "2025-08-01",
      description: "100 shares",
      deferredGain: { longTerm: 4000 },
      heldAtYearEnd: true,
      ...value,
    });
  const periodStart = factOf("capital_gains", qofPeriodStartKeyOf(QOF_KEY), {
    longTerm: "2025-06-10",
  });

  it("a 2025 deferral files the schedule and adds the $4,000 back on line 12b", () => {
    const run = evaluate([...withoutCarryover, qof({}), periodStart]);
    expect(run.line("schedule-d-ca", "3.line.12b")).toBe(4000);
    expect(run.line("schedule-d-ca", "3.line.12a")).toBeUndefined();
  });

  // A 2022 gain deferred then; $5,000 of it is included in 2025 federally.
  const included = (californiaTaxedGain?: boolean) =>
    qof({
      dateAcquired: "2022-05-01",
      deferredGain: { longTerm: 5000 },
      heldAtYearEnd: false,
      events: [
        {
          date: "2025-04-01",
          description: "Sale of 100 shares",
          includedGain: { longTerm: 5000 },
          disposition: { form1099BReceived: true },
        },
      ],
      ...(californiaTaxedGain === undefined ? {} : { californiaTaxedGain }),
    });

  it("asks whether California taxed an included gain", () => {
    const run = evaluate([...withoutCarryover, included()]);
    expect(run.pending()).toContain(QOF_KEY);
    expect(run.line("schedule-d-ca", "3.line.11")).toBeUndefined();
  });

  it("subtracts the $5,000 California taxed before, and keeps it when California did not", () => {
    const taxed = evaluate([...withoutCarryover, included(true)]);
    expect(taxed.line("schedule-d-ca", "3.line.12a")).toBe(5000);
    const notTaxed = evaluate([...withoutCarryover, included(false)]);
    expect(notTaxed.line("schedule-d-ca", "0.line.1d.gain")).toBe(5000);
  });
});

describe("schedule-d-ca-F4: Form 6781 on line 1", () => {
  it("carries a $10,000 section 1256 gain, so line 12a stays the $2,500 carryover", () => {
    const statement = factOf("capital_gains", makeSection1256StatementFactKey("summit"), {
      brokerName: "Summit Brokerage",
      box11: 10000,
    });
    const run = evaluate([...base.facts, statement]);
    expect(run.line("schedule-d-ca", "0.line.1d.description")).toBe(SECTION_1256_ROW);
    expect(run.line("schedule-d-ca", "0.line.1d.gain")).toBe(10000);
    expect(run.line("schedule-d-ca", "3.line.12a")).toBe(2500);
  });
});

describe("schedule-d-ca-F5: a sale in a foreign currency", () => {
  // Proceeds of 20,000 in a foreign currency, with a stated California basis of $10,000.
  const sale = (foreignCurrency: TradeFactValue["foreignCurrency"]): TaxFactRow[] => {
    const trade: TradeFactValue = {
      tradeId: "smt-fx-01",
      description: "GAMMA AG",
      quantity: 10,
      dateAcquired: "01/02/20",
      dateSold: "03/03/25",
      proceeds: 20000,
      costBasis: 10000,
      foreignCurrency,
    };
    return [
      factOf("investment_income", makeTradeFactKey("summit-brokerage", trade.tradeId), trade),
      factOf("capital_gains", makeCaliforniaBasisFactKey("summit-brokerage", trade.tradeId), 10000),
    ];
  };

  it("is a gap, not a $0 gain, when the currency has no rate", () => {
    const run = evaluate([...base.facts, ...sale({ code: "XAU" })]);
    expect(String(run.line("schedule-d-ca", "3.line.11"))).toMatch(/^unsupported: /);
  });

  it("waits for the settlement date", () => {
    const run = evaluate([...base.facts, ...sale({ code: "EUR" })]);
    expect(run.line("schedule-d-ca", "3.line.11")).toBeUndefined();
    expect(run.line("schedule-d-ca", "3.line.12a")).toBeUndefined();
  });
});

describe("column (a) of a sale that is not stock", () => {
  it("prints the description with no share count", () => {
    const land = factOf("investment_income", makeTradeFactKey("summit-brokerage", "land-01"), {
      tradeId: "land-01",
      description: "Lot 4, Fresno County",
      quantity: 1,
      noShareCount: true,
      dateAcquired: "01/02/20",
      dateSold: "03/03/25",
      proceeds: 50000,
      costBasis: 40000,
    } satisfies TradeFactValue);
    const run = evaluate([...base.facts, land]);
    expect(run.line("schedule-d-ca", "0.line.1d.description")).toBe("Lot 4, Fresno County");
  });
});
