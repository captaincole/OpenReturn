/*
 * Schedule C (Form 5713) on a whole return: who files, the answers it asks
 * for, what it reads from Schedules A and B (Form 5713), the reduction on Form
 * 1116 (lines 12 and 34) and on the election's credit, Schedule 3 line 1, and
 * Form 5713 line 6a. The synthetic falion (factor), marillin (attributable),
 * sylvase (two boycotts, the election) and laras (the election, no method)
 * scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeExtraterritorialIncomeFactKey,
  makeStatedForeignTaxKey,
  type InternationalBoycottAttributedValue,
  type InternationalBoycottFactorValue,
  type InternationalBoycottReportValue,
  type StatedForeignTaxValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form1116Set, isGap } from "../../../../src/federal/1116/copies.js";
import { withoutBoycottReduction } from "../../../../src/federal/1116/credit.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { falionScenario as falion } from "../../../scenarios/synthetic/falion/index.js";
import { larasScenario as laras } from "../../../scenarios/synthetic/laras/index.js";
import { marillinScenario as marillin } from "../../../scenarios/synthetic/marillin/index.js";
import { sylvaseScenario as sylvase } from "../../../scenarios/synthetic/sylvase/index.js";
import type { Scenario } from "../../../types.js";
import {
  falionWithBoycottIncome,
  larasWithBoycottIncome,
  marillinWithBoycottIncome,
} from "./boycottIncomeFacts.js";

const FORM = "form-5713-schedule-c";

const factRow = (base: Scenario, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category: "foreign",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-29T00:00:00Z",
});

/* The base's facts with one fact replaced (undefined removes it). */
function factsWith(base: Scenario, key: string, value?: unknown): TaxFactRow[] {
  const others = base.facts.filter((fact) => fact.key !== key);
  return value === undefined ? others : [...others, factRow(base, key, value)];
}

const valueOf = (base: Scenario, key: string) => base.facts.find((fact) => fact.key === key)!.value;

const decision = (base: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(base: Scenario, facts: TaxFactRow[], decisions = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-c-5713-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
  };
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const reason = (id: string) => {
    const found = field(id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  return { files, value, reason, pending: pendingInputs(result).pendingFacts };
}

const SCHEDULE_3_LINE_1 = "schedule-3.0.line.1";
const LINE_34 = "form-1116.1.line.34_reduction_international_boycott";
const LINE_35 = "form-1116.1.line.35_foreign_tax_credit";

/* falion with no boycott agreement on the report. */
function withoutAgreement(base: Scenario): TaxFactRow[] {
  const report = valueOf(base, INTERNATIONAL_BOYCOTT_REPORT_KEY) as InternationalBoycottReportValue;
  const noAgreement = {
    ...report,
    requests: report.requests.map((request) => ({ ...request, agreements: 0 })),
  };
  return factsWith(base, INTERNATIONAL_BOYCOTT_REPORT_KEY, noAgreement);
}

/* Scenario facts with CFC and IC-DISC boycott income cleared so Form 1040/1116 credit arithmetic runs unguarded. */
function creditOnlyFacts(base: Scenario): TaxFactRow[] {
  return base.facts
    .filter((fact) => fact.key !== INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY)
    .map((fact) => {
      if (fact.key === INTERNATIONAL_BOYCOTT_REPORT_KEY) {
        const report = fact.value as InternationalBoycottReportValue;
        return {
          ...fact,
          value: {
            ...report,
            ownsIcDiscStock: false,
            icDiscDeferralShare: undefined,
            cfcEarningsShare: undefined,
            entities: report.entities.map((entity) =>
              entity.kind === "foreign_corporation"
                ? { ...entity, controlledForeignCorporation: false }
                : entity,
            ),
          },
        };
      }
      if (fact.key === INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY) {
        const attributed = fact.value as InternationalBoycottAttributedValue;
        return {
          ...fact,
          value: {
            operations: attributed.operations.map(
              ({ subpartFIncome: _s, icDisc: _i, ...rest }) => rest,
            ),
          },
        };
      }
      return fact;
    });
}

describe("Schedule C (Form 5713) who files (irs-5713-schc-form-2025::sec::who-must-file::b01)", () => {
  it("files with Schedule A (the factor method)", () => {
    const run = evaluate(falion, falion.facts);
    expect(run.files("form-5713-schedule-a")).toBe(true);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
  });

  it("files with Schedule B (the attributable method)", () => {
    const run = evaluate(marillin, marillin.facts);
    expect(run.files("form-5713-schedule-b")).toBe(true);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
  });

  it("files while the method waits, asks for it, and the credit stays the named gap (laras)", () => {
    const run = evaluate(laras, creditOnlyFacts(laras));
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([INTERNATIONAL_BOYCOTT_METHOD_KEY]);
    expect(run.value(`${FORM}.0.line.1a_boycott_factor_method`)).toBeUndefined();
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain("boycott agreement");
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
  });

  it("does not file with no boycott agreement, and the credit takes no reduction", () => {
    const run = evaluate(falion, withoutAgreement(falion));
    expect(run.files(FORM)).toBe(false);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(6400);
    expect(run.value(LINE_34)).toBeUndefined();
  });

  it("follows the explicit decision both ways", () => {
    const off = evaluate(falion, creditOnlyFacts(falion), [
      ...falion.decisions,
      decision(falion, "decisions.scope.must_file_5713_schedule_c", false),
    ]);
    expect(off.files(FORM)).toBe(false);
    // The reduction is Schedule A's factor, so Form 1116 keeps it.
    expect(off.value(LINE_34)).toBe(1360);
    const on = evaluate(falion, withoutAgreement(falion), [
      ...falion.decisions,
      decision(falion, "decisions.scope.must_file_5713_schedule_c", true),
    ]);
    expect(on.files(FORM)).toBe(true);
    expect(on.reason(`${FORM}.0.line.2a1_foreign_tax_credit_before_adjustment`)).toContain(
      "no boycott agreement",
    );
  });

  it("is a gap on every line for a malformed tax-effect fact", () => {
    const run = evaluate(
      falion,
      factsWith(falion, INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY, { cfcTotalIncomeShare: -5 }),
    );
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(`${FORM}.0.line.1a_boycott_factor_method`)).toContain("malformed");
  });
});

describe("Schedule C (Form 5713) waits with Schedules A and B", () => {
  it("asks for the method; Schedule A waits for it and the credit is the named gap", () => {
    const run = evaluate(falion, factsWith(falion, INTERNATIONAL_BOYCOTT_METHOD_KEY));
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBeUndefined();
    expect(run.reason(LINE_35)).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
  });

  it("waits for the Schedule A amounts with the factor method, and so does Form 1116", () => {
    const run = evaluate(falion, factsWith(falion, INTERNATIONAL_BOYCOTT_FACTOR_KEY));
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_FACTOR_KEY);
    expect(run.value(`${FORM}.0.line.1a_boycott_factor_method`)).toBe(true);
    expect(run.value(`${FORM}.0.line.2a2_boycott_factor`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBeUndefined();
    expect(run.reason(LINE_35)).toContain(INTERNATIONAL_BOYCOTT_FACTOR_KEY);
  });

  it("waits for the Schedule B amounts with the attributable method, and so does Form 1116", () => {
    const run = evaluate(
      marillin,
      creditOnlyFacts(marillin).filter((fact) => fact.key !== INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY),
    );
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY);
    expect(run.value(`${FORM}.0.line.2b_specifically_attributable_amount`)).toBeUndefined();
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain(INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY);
  });

  it("shows Schedule A's gap on its lines and on the credit", () => {
    const factor = valueOf(falion, INTERNATIONAL_BOYCOTT_FACTOR_KEY) as object;
    const run = evaluate(
      falion,
      factsWith(falion, INTERNATIONAL_BOYCOTT_FACTOR_KEY, { ...factor, foreignSales: 1000 }),
    );
    expect(run.reason(`${FORM}.0.line.2a2_boycott_factor`)).toContain("more than line 2b");
    expect(run.reason(`${FORM}.0.line.3a5_subpart_f_boycott_income`)).toContain(
      "more than line 2b",
    );
    expect(run.reason(LINE_35)).toContain("more than line 2b");
  });

  it("asks for the line 3a shares with a CFC and the factor method; Schedule 1 line 8n is guarded while they wait", () => {
    const run = evaluate(falion, factsWith(falion, INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY));
    expect(run.pending).toEqual([INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY]);
    expect(run.value(`${FORM}.0.line.3a5_subpart_f_boycott_income`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.3a4_boycott_factor`)).toBe("0.2125");
    expect(run.reason("schedule-1.0.line.8n")).toContain("subpart F");
  });
});

describe("Form 1116 and Schedule 3 line 1 take the reduction", () => {
  it("the factor method: line 34 is Schedule C line 2a(3), line 35 is line 2a(4)", () => {
    const run = evaluate(falion, creditOnlyFacts(falion));
    expect(run.value("form-5713-schedule-a.0.line.3_international_boycott_factor")).toBe("0.2125");
    expect(run.value(`${FORM}.0.line.2a2_boycott_factor`)).toBe("0.2125");
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBe(1360);
    expect(run.value(LINE_34)).toBe(1360);
    expect(run.value(`${FORM}.0.line.2a4_adjusted_foreign_tax_credit`)).toBe(5040);
    expect(run.value(LINE_35)).toBe(5040);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(5040);
    expect(run.value("form-1040.line.22")).toBe(30347 - 5040);
  });

  it("the attributable method: line 12 takes Schedule B line o, column (4), and line 34 stays blank", () => {
    const full = evaluate(marillin, marillinWithBoycottIncome.facts);
    expect(full.value("form-5713-schedule-b.0.line.o_col_4")).toBe(2600);
    expect(full.value(`${FORM}.0.line.2b_specifically_attributable_amount`)).toBe(2600);
    expect(full.value(`${FORM}.0.line.3b_specifically_attributable_amount`)).toBe(7400);
    expect(full.value(`${FORM}.0.line.4b_specifically_attributable_amount`)).toBe(1151);

    const run = evaluate(marillin, creditOnlyFacts(marillin));
    expect(run.value("form-1116.1.line.12_reduction_in_foreign_taxes")).toBe(2600);
    expect(run.value("form-1116.1.line.14_foreign_taxes_available_for_credit")).toBe(1600);
    expect(run.value(LINE_34)).toBeUndefined();
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(1600);
  });

  /* Decision 5713-schedule-c-2: the factors of every Schedule A, added. */
  it("two boycotts: the factors of both Schedules A added (sylvase)", () => {
    const run = evaluate(sylvase, sylvase.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
    expect(run.value(`${FORM}.0.line.2a2_boycott_factor`)).toBe("0.2471");
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBe(46);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(141);
  });
});

describe("the attributable taxes by Form 1116 category", () => {
  /* marillin with passive category taxes too, so both Forms 1116 file. */
  const passiveTax: StatedForeignTaxValue = {
    payer: "Harbor Global Fund",
    country: "Various",
    category: "passive",
    incomeKind: "dividends",
    description: "Dividends",
    grossIncome: 5000,
    foreignTaxPaid: 500,
    foreignTaxInForeignCurrency: 500,
    datePaid: "Various",
  };
  const withPassive = (split?: unknown) => {
    const facts = [
      ...creditOnlyFacts(marillin),
      factRow(marillin, makeStatedForeignTaxKey("harbor-fund"), passiveTax),
      { ...factRow(marillin, PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0), category: "other" },
    ];
    const withSplit =
      split === undefined
        ? facts
        : [
            ...facts,
            factRow(marillin, INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY, {
              attributableForeignTaxes: split,
            }),
          ];
    return evaluate(marillin, withSplit);
  };

  it("one category takes the whole total with no split asked (marillin, general)", () => {
    const run = evaluate(marillin, marillin.facts);
    expect(run.pending).not.toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
  });

  it("asks for the split when the credit claims both categories", () => {
    const run = withPassive();
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
  });

  it("takes a split that adds to line o, column (4)", () => {
    const run = withPassive({ passive: 100, general: 2500 });
    expect(run.pending).not.toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(SCHEDULE_3_LINE_1)).toBeUndefined();
  });

  it("is a gap when the parts do not add to line o, column (4)", () => {
    const run = withPassive({ general: 2000 });
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain("do not add");
  });

  it("is a gap when a category's part is more than its taxes", () => {
    const run = withPassive({ passive: 2600 });
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain("passive category");
  });
});

describe("Form 5713 line 6a is the credit before the reduction", () => {
  /* "the foreign tax credit before adjustment" (irs-5713-inst-2025::sec::line-6a::b01). */
  it("without the reduction, Form 1116 line 32 is the credit before line 12 takes the attributable taxes", () => {
    const result = evaluateScenario({
      filing: { id: "schedule-c-5713-test", taxYear: marillin.taxYear },
      facts: creditOnlyFacts(marillin),
      decisions: marillin.decisions,
      authEmail: null,
    });
    const values: Record<string, unknown> = {};
    for (const form of result.forms.values()) {
      for (const each of form.fields) if (each.result.ok) values[each.fieldId] = each.result.value;
    }
    const line32 = (info: typeof result.filingInfo) => {
      const set = form1116Set(values, info);
      return set === undefined || isGap(set) || isGap(set.partIV) ? undefined : set.partIV?.line32;
    };
    expect(line32(result.filingInfo)).toBe(1600);
    expect(line32(withoutBoycottReduction(result.filingInfo))).toBe(4200);
    expect(values["form-5713.0.line.6a_foreign_tax_credit"]).toBe(4200);
  });
});

describe("Schedule C (Form 5713) with the election and no Form 1116 (laras)", () => {
  const report = valueOf(
    laras,
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
  ) as InternationalBoycottReportValue;

  it("the factor method lowers the election's credit by the factor", () => {
    const israel = report.operations.filter((operation) => operation.table !== "other_boycott");
    const factor = {
      schedules: [
        {
          boycottedCountry: "Israel",
          operations: israel.map((operation, index) => ({
            operationId: operation.id,
            purchases: 0,
            sales: index === 0 ? 21250 : 0,
            payroll: 0,
          })),
        },
      ],
      foreignPurchases: 0,
      foreignSales: 100000,
      foreignPayroll: 0,
    };
    const run = evaluate(laras, [
      ...creditOnlyFacts(laras),
      factRow(laras, INTERNATIONAL_BOYCOTT_METHOD_KEY, "boycott_factor"),
      factRow(laras, INTERNATIONAL_BOYCOTT_FACTOR_KEY, factor),
    ]);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
    expect(run.value(`${FORM}.0.line.2a1_foreign_tax_credit_before_adjustment`)).toBe(42);
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBe(9);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(33);
    expect(run.value("form-5713.0.line.6a_foreign_tax_credit")).toBe(42);
  });

  it("the attributable method takes the taxes off before the election's credit", () => {
    const attributed = {
      operations: report.operations.map((operation, index) =>
        index === 0
          ? { operationId: operation.id, boycottOperation: true, foreignTaxes: 12 }
          : { operationId: operation.id, boycottOperation: false },
      ),
    };
    const run = evaluate(laras, [
      ...creditOnlyFacts(laras),
      factRow(laras, INTERNATIONAL_BOYCOTT_METHOD_KEY, "specific_attribution"),
      factRow(laras, INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY, attributed),
    ]);
    expect(run.pending).toEqual([]);
    expect(run.value(`${FORM}.0.line.2b_specifically_attributable_amount`)).toBe(12);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(30);
  });
});

describe("lines an individual leaves blank", () => {
  it("line 5 stays blank: an individual is not a foreign sales corporation", () => {
    const run = evaluate(falion, falion.facts);
    expect(run.value(`${FORM}.0.line.5a3_exempt_fsc_boycott_income`)).toBeUndefined();
    expect(run.reason(`${FORM}.0.line.5a3_exempt_fsc_boycott_income`)).toBeUndefined();
  });
});

describe("Schedule C (Form 5713) law-audit fixes (F3, F4, F5, F7)", () => {
  it("5713-schedule-c-F3: guards Schedule 1 line 8n even when Form 5471 is not filed", () => {
    const runFalion = evaluate(falion, falionWithBoycottIncome.facts);
    expect(runFalion.files("form-5471")).toBe(false);
    expect(runFalion.files("schedule-1")).toBe(true);
    expect(runFalion.reason("schedule-1.0.line.8n")).toContain("subpart F");

    const runMarillin = evaluate(marillin, marillinWithBoycottIncome.facts);
    expect(runMarillin.files("form-5471")).toBe(false);
    expect(runMarillin.files("schedule-1")).toBe(true);
    expect(runMarillin.reason("schedule-1.0.line.8n")).toContain("subpart F");

    // $0 CFC boycott income does not trigger Schedule 1 or guard line 8n
    const zeroCfc = evaluate(
      falion,
      factsWith(falionWithBoycottIncome, INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY, {
        cfcTotalIncomeShare: 10000,
        cfcIncludedIncomeShare: 10000,
      }),
    );
    expect(zeroCfc.files("schedule-1")).toBe(false);
  });

  it("5713-schedule-c-F4: guards Form 1040 line 3b when Schedule C line 4a(3)/4b is > 0 or waiting", () => {
    const runFalion = evaluate(falion, falionWithBoycottIncome.facts);
    expect(runFalion.reason("form-1040.line.3b")).toContain("IC-DISC");

    const runMarillin = evaluate(marillin, marillinWithBoycottIncome.facts);
    expect(runMarillin.reason("form-1040.line.3b")).toContain("IC-DISC");

    const runLaras = evaluate(laras, larasWithBoycottIncome.facts);
    expect(runLaras.reason("form-1040.line.3b")).toContain("IC-DISC");

    // Sylvase owns no IC-DISC stock: line 3b is unguarded
    const runSylvase = evaluate(sylvase, sylvase.facts);
    expect(runSylvase.reason("form-1040.line.3b")).toBeUndefined();
    expect(runSylvase.value("form-1040.line.3b")).toBe(6240);

    // $0 IC-DISC deferral share (line 4a(3) = 0): line 3b is unguarded
    const report = valueOf(
      falionWithBoycottIncome,
      INTERNATIONAL_BOYCOTT_REPORT_KEY,
    ) as InternationalBoycottReportValue;
    const zeroDisc = evaluate(
      falion,
      factsWith(falionWithBoycottIncome, INTERNATIONAL_BOYCOTT_REPORT_KEY, {
        ...report,
        icDiscDeferralShare: 0,
      }),
    );
    expect(zeroDisc.reason("form-1040.line.3b")).toBeUndefined();
  });

  it("5713-schedule-c-F5: applies Schedule A combined boycott factor to Form 8873 line 50 and guards waiting/overlapping reductions", () => {
    const businessKey = makeBusinessFactKey("pumps");
    const businessFact = {
      ...factRow(sylvase, businessKey, {
        owner: "taxpayer",
        name: "Ardenhall Pumps",
        activity: "Pump manufacturing",
        businessCode: "333914",
        accountingMethod: "cash",
        materiallyParticipated: true,
        sellsGoods: false,
        grossReceipts: 200000,
      }),
      category: "self_employment",
    };
    const etiFact = (extra: Record<string, unknown> = {}) =>
      factRow(sylvase, makeExtraterritorialIncomeFactKey("pumps"), {
        activity: { kind: "business", businessKey },
        transactionsAfterSept302000: true,
        transactionsBefore2005: true,
        businessActivityCode: "333914",
        productLine: "Pumps",
        reportingBasis: "aggregate_on_form",
        receipts: { sale: 100000 },
        ...extra,
      });

    // Omitted boycottAndBribesReduction: Form 8873 computes lines 46–49 and line 50 = round(15000 * 0.2471) = 3707
    const run = evaluate(sylvase, [...sylvase.facts, businessFact, etiFact()]);
    expect(run.value("form-8873.1.line.49_add_45_and_48_dollars")).toBe(15000);
    expect(run.value("form-8873.1.line.50_boycott_bribes_reduction_dollars")).toBe(3707);
    expect(run.value("form-8873.1.line.52_extraterritorial_income_exclusion_dollars")).toBe(11293);
    expect(run.value(`${FORM}.1.line.6a_form_8873_line_49_amount`)).toBe(15000);
    expect(run.value(`${FORM}.1.line.6c_qualifying_foreign_trade_income_reduction`)).toBe(3707);
    // Schedule C (Form 1040) receives the reduced exclusion (11293), not unreduced 15000
    expect(run.value("schedule-c.0.line.27b")).toBe(11293);

    /*
     * Waiting boycott factor: Form 8873 Part IV is gapped, nothing placed on
     * Schedule C (Form 1040), and Schedule A still files alongside Schedule B.
     */
    const waitingFacts = [
      ...sylvase.facts
        .filter((fact) => fact.key !== INTERNATIONAL_BOYCOTT_FACTOR_KEY)
        .map((fact) =>
          fact.key === INTERNATIONAL_BOYCOTT_METHOD_KEY
            ? { ...fact, value: "specific_attribution" }
            : fact,
        ),
      businessFact,
      etiFact(),
    ];
    const runWaiting = evaluate(sylvase, waitingFacts);
    expect(runWaiting.files("form-5713-schedule-a")).toBe(true);
    expect(
      runWaiting.reason("form-8873.1.line.52_extraterritorial_income_exclusion_dollars"),
    ).toContain("boycott");
    expect(runWaiting.value("schedule-c.0.line.27b")).toBeUndefined();

    // Ambiguous nonzero stated boycottAndBribesReduction alongside positive boycott factor: gapped
    const runAmbiguous = evaluate(sylvase, [
      ...sylvase.facts,
      businessFact,
      etiFact({ boycottAndBribesReduction: 500 }),
    ]);
    expect(runAmbiguous.reason("form-8873.1.line.50_boycott_bribes_reduction_dollars")).toContain(
      "boycott",
    );
    expect(runAmbiguous.value("schedule-c.0.line.27b")).toBeUndefined();
  });

  it("5713-schedule-c-F7: guards Schedule A line 6 (propagating to lines 7 and 17) when § 908(a) reduces foreign tax credit", () => {
    const itemizedDecisions = [
      ...sylvase.decisions.filter((row) => row.decisionKey !== "decisions.itemize_vs_standard"),
      decision(sylvase, "decisions.itemize_vs_standard", "itemized"),
    ];
    const runItemized = evaluate(sylvase, sylvase.facts, itemizedDecisions);
    expect(runItemized.files("schedule-a")).toBe(true);
    expect(runItemized.reason("schedule-a.0.line.6_other_taxes_amount")).toContain("908(b)");
    expect(runItemized.value("schedule-a.0.line.7_total_taxes")).toBeUndefined();
    expect(runItemized.value("schedule-a.0.line.17_total_itemized_deductions")).toBeUndefined();

    // Specific attribution with positive attributable taxes also guards Schedule A line 6
    const marillinItemized = [
      ...marillin.decisions.filter((row) => row.decisionKey !== "decisions.itemize_vs_standard"),
      decision(marillin, "decisions.itemize_vs_standard", "itemized"),
    ];
    const runAttr = evaluate(marillin, marillin.facts, marillinItemized);
    expect(runAttr.reason("schedule-a.0.line.6_other_taxes_amount")).toContain("908(b)");

    // Zero boycott factor (all operations rebutted) does not guard Schedule A line 6
    const factor = valueOf(
      sylvase,
      INTERNATIONAL_BOYCOTT_FACTOR_KEY,
    ) as InternationalBoycottFactorValue;
    const allRebutted: InternationalBoycottFactorValue = {
      ...factor,
      schedules: factor.schedules.map((schedule) => ({
        ...schedule,
        operations: schedule.operations.map((op) => ({
          operationId: op.operationId,
          rebutted: true,
        })),
      })),
    };
    const runZero = evaluate(
      sylvase,
      factsWith(sylvase, INTERNATIONAL_BOYCOTT_FACTOR_KEY, allRebutted),
      itemizedDecisions,
    );
    expect(runZero.reason("schedule-a.0.line.6_other_taxes_amount")).toBeUndefined();
  });
});
