/*
 * Schedule A (Form 8995-A) on a whole return, built on the fera scenario: a
 * consulting firm (Schedule C) and two S corporation K-1s, all SSTBs, taxable
 * income before the QBI deduction of $236,453 (single).
 */

import { describe, expect, it } from "vitest";
import {
  FEDERAL_RETURN_KEYS,
  makeBusinessFactKey,
  makeSCorporationK1FactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { qbiIncomeMayExceedThreshold } from "../../../../src/federal/qbi/incomeBound.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ADVISORY_KEY, WEALTH_ID } from "../../../scenarios/synthetic/fera/facts.js";
import { feraScenario as fera } from "../../../scenarios/synthetic/fera/index.js";

const FORM = "form-8995-a-schedule-a";

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = fera.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-test", taxYear: 2025 },
    facts,
    decisions,
  });
  const field = (fieldId: string) =>
    [...result.forms.values()]
      .flatMap((form) => form.fields)
      .find((each) => each.fieldId === fieldId);
  return {
    value: (fieldId: string) => {
      const found = field(fieldId)?.result;
      return found?.ok ? found.value : undefined;
    },
    reason: (fieldId: string) => {
      const found = field(fieldId)?.result;
      return found && !found.ok && found.unsupported ? found.reason : undefined;
    },
    files: (formId: string) => {
      const mustFile = result.forms.get(formId)?.mustFile;
      return mustFile?.ok === true && mustFile.value;
    },
  };
}

const withAdvisory = (fields: Partial<BusinessFactValue>) =>
  fera.facts.map((fact) =>
    fact.key === ADVISORY_KEY
      ? { ...fact, value: { ...(fact.value as BusinessFactValue), ...fields } }
      : fact,
  );

const notSstb = (facts: TaxFactRow[]) =>
  facts.map((fact) => {
    if (fact.key === ADVISORY_KEY) {
      return { ...fact, value: { ...(fact.value as BusinessFactValue), specifiedService: false } };
    }
    if (fact.category !== "k1" || !("section199A" in (fact.value as object))) return fact;
    const k1 = fact.value as SCorporationK1FactValue;
    return {
      ...fact,
      value: { ...k1, section199A: { ...k1.section199A, specifiedService: false } },
    };
  });

describe("Schedule A (Form 8995-A): the fera return", () => {
  const run = evaluate(fera.facts);

  it("files with Form 8995-A, one column per SSTB in Part I order", () => {
    expect(run.files(FORM)).toBe(true);
    expect(run.value(`${FORM}.0.line.1a_trade_business_name_col_a`)).toBe(
      "Talvenor Strategy Advisors",
    );
    expect(run.value(`${FORM}.0.line.1b_taxpayer_id_col_c`)).toBe("00-0089952");
  });

  it("lines 5 to 10: 236,453 less 197,300 = 39,153; 0.78306; 21.694%", () => {
    expect(run.value(`${FORM}.0.line.5_taxable_income_before_qbid`)).toBe(236453);
    expect(run.value(`${FORM}.0.line.7_taxable_income_over_threshold`)).toBe(39153);
    expect(run.value(`${FORM}.0.line.9_phase_in_ratio`)).toBe("0.78306");
    expect(run.value(`${FORM}.0.line.10_applicable_percentage`)).toBe("21.694");
  });

  it("Form 8995-A lines 2, 4 and 7 take lines 11, 12 and 13 of the same business", () => {
    for (const column of ["a", "b", "c"]) {
      expect(run.value(`form-8995-a.0.line.2_${column}`)).toBe(
        run.value(`${FORM}.0.line.11_applicable_pct_qbi_col_${column}`),
      );
      expect(run.value(`form-8995-a.0.line.4_${column}`)).toBe(
        run.value(`${FORM}.0.line.12_applicable_pct_w2_wages_col_${column}`),
      );
      expect(run.value(`form-8995-a.0.line.7_${column}`)).toBe(
        run.value(`${FORM}.0.line.13_applicable_pct_ubia_col_${column}`),
      );
    }
    // 201,203 x 21.694% = 43,649.
    expect(run.value("form-8995-a.0.line.2_a")).toBe(43649);
  });

  it("Part II is blank with no qualified PTP income", () => {
    expect(run.value(`${FORM}.0.line.24_applicable_pct_ptp_income`)).toBeUndefined();
    expect(run.reason(`${FORM}.0.line.24_applicable_pct_ptp_income`)).toBeUndefined();
  });
});

describe("who files Schedule A", () => {
  it("income at or below the threshold: no Schedule A, Form 8995-A takes the whole QBI", () => {
    const run = evaluate(withAdvisory({ grossReceipts: 360_000 }));
    expect(run.value("form-8995-a.1.line.33")).toBeLessThanOrEqual(197300);
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-8995-a.0.line.2_b")).toBe(38400);
  });

  it("income above the range: the SSTBs leave Part I, and Schedule A does not file", () => {
    const run = evaluate(withAdvisory({ grossReceipts: 440_000 }));
    expect(run.value("form-8995-a.1.line.33")).toBeGreaterThan(247300);
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-8995-a.1.line.27")).toBe(0);
  });

  it("no SSTB: no Schedule A, and each business's full QBI is on line 2", () => {
    const run = evaluate(notSstb(fera.facts));
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-8995-a.0.line.2_a")).toBe(201203);
  });

  it("the explicit decision false leaves Form 8995-A line 2 of an SSTB blank", () => {
    const decisions = [
      ...fera.decisions,
      decisionRow({
        userId: fera.userId,
        taxYear: fera.taxYear,
        key: "decisions.scope.must_file_8995_a_schedule_a",
        decision: false,
        rationale: "test",
      }),
    ];
    const run = evaluate(fera.facts, decisions);
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-8995-a.0.line.2_a")).toBeUndefined();
  });
});

describe("Part II: an SSTB that is a PTP", () => {
  it("a K-1 with qualified PTP income makes Part II a gap", () => {
    const key = makeSCorporationK1FactKey(WEALTH_ID);
    const facts = fera.facts.map((fact) => {
      if (fact.key !== key) return fact;
      const k1 = fact.value as SCorporationK1FactValue;
      return {
        ...fact,
        value: { ...k1, section199A: { ...k1.section199A, qualifiedPtpIncome: 900 } },
      };
    });
    const run = evaluate(facts);
    expect(run.reason(`${FORM}.0.line.16_qualified_ptp_income_col_a`)).toContain("PTP");
  });
});

describe("more businesses than columns", () => {
  it("a fourth SSTB in the phase-in range: Schedule A fills three columns and Form 8995-A includes all four on line 16", () => {
    const advisoryFact = fera.facts.find((fact) => fact.key === ADVISORY_KEY)!;
    const second = {
      ...(advisoryFact.value as BusinessFactValue),
      name: "Talvenor Executive Coaching",
      ein: "00-0089953",
      grossReceipts: 5_000,
      expenses: {},
    };
    const key = makeBusinessFactKey("talvenor-executive-coaching");
    const run = evaluate([...fera.facts, { ...advisoryFact, id: `f-${key}`, key, value: second }]);
    expect(run.value(`${FORM}.0.line.1a_trade_business_name_col_c`)).toBeDefined();
    expect(run.value("form-8995-a.0.line.16")).toBeGreaterThan(0);
    expect(run.value("form-8995-a.1.line.39")).toBeGreaterThan(0);
  });
});

describe("no SSTB, nothing changes", () => {
  it("Form 8995-A lines 4 and 7 take the business's own answers", () => {
    const run = evaluate(notSstb(fera.facts));
    expect(run.value("form-8995-a.0.line.4_a")).toBe(52000);
    expect(run.value("form-8995-a.0.line.7_b")).toBe(210000);
    expect(run.value("form-8995-a.0.part1.business_b_aggregation")).toBe(false);
  });
});

describe("8995-a-schedule-a-F1: actual taxable income in the phase-in range while the bound is below", () => {
  const file8995ADecisions: AIDecisionRow[] = [
    ...fera.decisions,
    decisionRow({
      userId: fera.userId,
      taxYear: fera.taxYear,
      key: "decisions.scope.must_file_8995_a",
      decision: true,
      rationale: "test",
    }),
  ];

  const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
    id: `f-${key}`,
    userId: fera.userId,
    taxYear: fera.taxYear,
    category,
    key,
    value,
    sourceNote: "test",
    createdAt: "2026-11-28T00:00:00Z",
  });

  const resolverInputs = (facts: TaxFactRow[]) =>
    makeResolverInputs({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: file8995ADecisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });

  // $140k W-2 + $15k Schedule C + $51k K-1 = $206k MAGI; less $15,750 standard = $190,250 <= $197,300.
  const belowBoundFacts: TaxFactRow[] = [
    ...withAdvisory({ grossReceipts: 220_000 }),
    fact("wages", makeW2FactKey("employer"), {
      employerName: "Employer",
      employerEin: "00-0000001",
      box1: 140_000,
      box2: 0,
      box3: 140_000,
    }),
  ];

  it("householdEmployeeWages pushing actual taxable income into the phase-in range files Schedule A", () => {
    const facts: TaxFactRow[] = [
      ...belowBoundFacts,
      fact("other", FEDERAL_RETURN_KEYS.householdEmployeeWages, 20_000),
    ];
    expect(qbiIncomeMayExceedThreshold(resolverInputs(facts))).toBe(false);
    const run = evaluate(facts, file8995ADecisions);
    expect(run.value("form-8995-a.1.line.33")).toBeGreaterThan(197300);
    expect(run.value("form-8995-a.1.line.33")).toBeLessThanOrEqual(247300);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("form-8995-a.0.line.2_a")).toBeDefined();
    expect(run.value("form-8995-a.0.line.2_a")).toBe(
      run.value(`${FORM}.0.line.11_applicable_pct_qbi_col_a`),
    );
  });

  it("dualStatusAlien removing standard deduction into the phase-in range files Schedule A", () => {
    const facts: TaxFactRow[] = [
      ...belowBoundFacts,
      fact("other", FEDERAL_RETURN_KEYS.dualStatusAlien, true),
    ];
    expect(qbiIncomeMayExceedThreshold(resolverInputs(facts))).toBe(false);
    const run = evaluate(facts, file8995ADecisions);
    expect(run.value("form-8995-a.1.line.33")).toBeGreaterThan(197300);
    expect(run.value("form-8995-a.1.line.33")).toBeLessThanOrEqual(247300);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("form-8995-a.0.line.2_a")).toBeDefined();
    expect(run.value("form-8995-a.0.line.2_a")).toBe(
      run.value(`${FORM}.0.line.11_applicable_pct_qbi_col_a`),
    );
  });

  it("still drops Schedule A when actual taxable income is at or below the threshold even with Form 8995-A filing", () => {
    expect(qbiIncomeMayExceedThreshold(resolverInputs(belowBoundFacts))).toBe(false);
    const run = evaluate(belowBoundFacts, file8995ADecisions);
    expect(run.value("form-8995-a.1.line.33")).toBeLessThanOrEqual(197300);
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-8995-a.0.line.2_b")).toBe(38400);
  });
});
