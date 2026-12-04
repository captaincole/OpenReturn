/*
 * Schedule D (540NR) law audit findings (docs/law-audit/fixes/schedule-d-540nr.md),
 * each on a whole Form 540NR return. "Full-year nonresidents or part-year
 * residents report gains and losses as if they were full-year residents for
 * the entire year using California amounts. Therefore, all gains and losses
 * must be reported" (ca-540nr-sched-d-inst-2025::sec::purpose::b01).
 */

import { describe, expect, it } from "vitest";
import {
  SECTION_1231_KEYS,
  makeCaliforniaBasisFactKey,
  makeDividendFactKey,
  makeQofInvestmentFactKey,
  makeTradeFactKey,
  type BusinessPropertySaleFactValue,
  type QofInvestmentFactValue,
  type TradeFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { nildraScenario as nildra } from "../../../../scenarios/synthetic/nildra/index.js";
import { tylinScenario as tylin } from "../../../../scenarios/synthetic/tylin/index.js";
import type { Scenario } from "../../../../types.js";

const SD = "schedule-d-540nr";
const CA = "schedule-ca-540nr";

const decisionOf = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The scenario's return as a part-year resident's Form 540NR. */
function evaluate(scenario: Scenario, facts: TaxFactRow[]) {
  const partYear = [
    decisionOf(scenario, "decisions.scope.ca_residency", "part_year"),
    decisionOf(scenario, "decisions.scope.must_file_540nr", true),
    decisionOf(scenario, "decisions.scope.must_file_ca_540", false),
  ];
  const result = evaluateScenario({
    filing: { id: "schedule-d-540nr-law-audit", taxYear: scenario.taxYear },
    facts,
    decisions: [
      ...scenario.decisions.filter(
        (each) => !partYear.some((answer) => answer.decisionKey === each.decisionKey),
      ),
      ...partYear,
    ],
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, files, pending: pendingInputs(result) };
}

/* Tylin's facts with no sale of business property: no capital gain or loss on the return. */
const withoutSales = tylin.facts.filter(
  (fact) =>
    !fact.key.startsWith("business_property_sale.") &&
    !fact.key.startsWith("section_179_recapture.") &&
    !fact.key.includes(".1099s.") &&
    fact.key !== SECTION_1231_KEYS.nonrecapturedLosses &&
    fact.key !== SECTION_1231_KEYS.californiaNonrecapturedLosses,
);

describe("schedule-d-540nr-F2: a California section 1231 gain from a federal Form 4797 loss", () => {
  /*
   * The audit's example on tylin's return: her only sale is yard land sold for
   * $35,000, with a $40,000 federal basis (a $5,000 federal section 1231 loss,
   * ordinary on Form 4797) and a $30,000 California basis (a $5,000 California
   * section 1231 gain, which Schedule D-1 sends to Schedule D line 1). Nothing
   * reaches federal Schedule D.
   */
  const land: BusinessPropertySaleFactValue = {
    description: "Yard land",
    kind: "land",
    dateAcquired: "2019-03-20",
    dateSold: "2025-07-15",
    grossSalesPrice: 35000,
    costOrOtherBasis: 40000,
    californiaCostOrOtherBasis: 30000,
  };
  const facts = (sale: BusinessPropertySaleFactValue) => {
    const kept = withoutSales;
    const template = tylin.facts.find((fact) => fact.key.startsWith("business_property_sale."))!;
    const value = { ...(template.value as BusinessPropertySaleFactValue), ...sale };
    delete (value as Partial<BusinessPropertySaleFactValue>).form1099SKey;
    delete (value as Partial<BusinessPropertySaleFactValue>).depreciationAllowed;
    delete (value as Partial<BusinessPropertySaleFactValue>).californiaDepreciationAllowed;
    return [...kept, { ...template, value }];
  };

  it("files Schedule D (540NR), whose lines and Schedule CA (540NR) line 7a are not a silent 0", () => {
    const run = evaluate(tylin, facts(land));
    expect(run.files("schedule-d")).toBe(false);
    expect(run.files(SD)).toBe(true);
    // The resident's return needs Schedule D-1, which the engine figures for Form 540 only.
    expect(run.field(SD, "0.line.4")).toMatchObject({ ok: false, unsupported: true });
    expect(String((run.field(SD, "0.line.12a") as { reason?: string }).reason)).toContain(
      "Schedule D-1",
    );
    const line7a = run.field(CA, "0.line.7a_additions");
    expect(line7a?.ok).toBe(false);
  });

  it("files the same way with no section 1231 loss to recapture stated (line 8)", () => {
    const stated = [
      ...facts(land),
      {
        ...tylin.facts[0]!,
        id: "f-ca-1231",
        category: "other",
        key: SECTION_1231_KEYS.californiaNonrecapturedLosses,
        value: 0,
      },
      {
        ...tylin.facts[0]!,
        id: "f-1231",
        category: "other",
        key: SECTION_1231_KEYS.nonrecapturedLosses,
        value: 0,
      },
    ];
    const run = evaluate(tylin, stated);
    expect(run.files(SD)).toBe(true);
    expect(run.field(SD, "0.line.4")).toMatchObject({ ok: false, unsupported: true });
  });

  it("files nothing when the California and federal amounts are the same loss", () => {
    const run = evaluate(tylin, facts({ ...land, californiaCostOrOtherBasis: undefined }));
    expect(run.files("schedule-d")).toBe(false);
    expect(run.files(SD)).toBe(false);
  });
});

describe("schedule-d-540nr-F3: a capital gain distribution in a foreign currency with no rate", () => {
  /*
   * "3 Capital gain distributions (federal Form 1099-DIV, box 2a)"
   * (ca-540nr-sched-d-face-2025::sec::face-page-1::b01). A dividend statement
   * in a currency with no exchange rate has no dollar amounts, so the engine
   * cannot tell whether box 2a holds one: the schedule files and line 3 is the
   * rate's gap, not a schedule that never files.
   */
  const dividend: TaxFactRow = {
    ...tylin.facts[0]!,
    id: "f-fx-dividend",
    category: "investment_income",
    key: makeDividendFactKey("zurich-fund"),
    value: { payerName: "Zurich Fund", box1a: 1200, box2a: 1200, foreignCurrency: { code: "XAU" } },
  };

  it("files Schedule D (540NR), and line 3 and the totals are gaps", () => {
    const run = evaluate(tylin, [...withoutSales, dividend]);
    expect(run.files(SD)).toBe(true);
    expect(run.field(SD, "0.line.3")?.ok).toBe(false);
    expect(run.field(SD, "0.line.11")?.ok).toBe(false);
  });

  it("files nothing for the same statement in U.S. dollars with no box 2a", () => {
    const dollars = { ...dividend, value: { payerName: "Zurich Fund", box1a: 1200 } };
    expect(evaluate(tylin, [...withoutSales, dollars]).files(SD)).toBe(false);
  });
});

describe("schedule-d-540nr-F3: a sale in a foreign currency with no rate (schedule-d-ca-F5)", () => {
  // Proceeds of 15,000 in a currency with no rate, with a stated California basis of $10,000.
  const trade: TradeFactValue = {
    tradeId: "fx-01",
    description: "GAMMA AG",
    quantity: 10,
    dateAcquired: "01/02/20",
    dateSold: "03/03/25",
    proceeds: 15000,
    costBasis: 10000,
    foreignCurrency: { code: "XAU" },
  };
  const facts = [
    ...nildra.facts,
    {
      ...nildra.facts[0]!,
      id: "f-fx",
      category: "investment_income",
      key: makeTradeFactKey("summit", trade.tradeId),
      value: trade,
    },
    {
      ...nildra.facts[0]!,
      id: "f-fx-ca",
      category: "capital_gains",
      key: makeCaliforniaBasisFactKey("summit", trade.tradeId),
      value: 10000,
    },
  ];

  it("is a gap on lines 4 to 12b, not a $0 gain", () => {
    const result = evaluateScenario({
      filing: { id: "schedule-d-540nr-fx", taxYear: nildra.taxYear },
      facts,
      decisions: nildra.decisions,
      authEmail: null,
    });
    const field = (id: string) =>
      result.forms.get(SD)?.fields.find((each) => each.fieldId === `${SD}.${id}`)?.result;
    for (const line of ["4", "8", "11", "12a"]) {
      expect(field(`0.line.${line}`)?.ok).toBe(false);
    }
  });
});

describe("schedule-d-540nr-F4: a qualified opportunity fund (line-1::b04)", () => {
  /*
   * "California does not conform to the deferral and exclusion of capital
   * gains reinvested or invested in qualified opportunity zone funds ... If,
   * for California purposes, gains from investment in qualified opportunity
   * zone property had been included in income during previous taxable years,
   * do not include the gain in the current year income." Nildra's Form 540NR
   * return: line 10 is $700 and line 11 −$3,000 without a fund.
   */
  const QOF_KEY = makeQofInvestmentFactKey("harbor");
  const qof = (value: Partial<QofInvestmentFactValue>): TaxFactRow => ({
    ...nildra.facts[0]!,
    id: "f-qof",
    category: "capital_gains",
    key: QOF_KEY,
    value: {
      qofEin: "00-0000001",
      dateAcquired: "2022-05-01",
      description: "100 shares",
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
      ...value,
    },
  });
  const run = (facts: TaxFactRow[]) => {
    const result = evaluateScenario({
      filing: { id: "schedule-d-540nr-qof", taxYear: nildra.taxYear },
      facts,
      decisions: nildra.decisions,
      authEmail: null,
    });
    const line = (id: string) => {
      const found = result.forms
        .get(SD)
        ?.fields.find((each) => each.fieldId === `${SD}.${id}`)?.result;
      return found?.ok ? found.value : found;
    };
    return { line, pending: pendingInputs(result).pendingFacts };
  };

  it("a fund fact the engine cannot read leaves lines 10, 12a and 12b blank behind the gap", () => {
    const gapped = run([...nildra.facts, qof({ qofEin: undefined })]);
    for (const id of ["0.line.10", "0.line.12a", "0.line.12b"]) {
      expect(gapped.line(id)).toMatchObject({ ok: false, behindGap: expect.anything() });
    }
  });

  it("asks whether California taxed a gain included this year, and line 11 waits", () => {
    const asked = run([...nildra.facts, qof({})]);
    expect(asked.pending).toContain(QOF_KEY);
    expect(asked.line("0.line.11")).toMatchObject({ ok: false });
  });

  it("subtracts the $5,000 California taxed before, and keeps it on line 1 when it did not", () => {
    const taxed = run([...nildra.facts, qof({ californiaTaxedGain: true })]);
    // Line 10 $5,700 (federal, with the inclusion) less line 11 −$3,000.
    expect(taxed.line("0.line.12a")).toBe(8700);
    const notTaxed = run([...nildra.facts, qof({ californiaTaxedGain: false })]);
    expect(notTaxed.line("0.line.1d.gain")).toBe(5000);
    // The row raises the California total gains (line 4) and net (line 8) by $5,000.
    expect(Number(notTaxed.line("0.line.4")) - Number(taxed.line("0.line.4"))).toBe(5000);
    expect(Number(notTaxed.line("0.line.8")) - Number(taxed.line("0.line.8"))).toBe(5000);
  });
});
