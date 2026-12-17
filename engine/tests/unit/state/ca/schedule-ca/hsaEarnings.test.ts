/*
 * Schedule CA (540) lines 2b and 3b column C: the interest and dividends an
 * HSA earns, which California taxes in the year earned
 * (state/ca/schedule-ca/hsaEarnings.ts, facts/kinds/caHsaEarnings.ts,
 * decision schedule-ca-5). The base is the synthetic taxpayer jisao: an HSA
 * (W-2 box 12 code W and a 1099-SA), a stated line 2b addition of 600, and
 * HSA earnings stated as 0.
 */

import { describe, expect, it } from "vitest";
import { CA_HSA_EARNINGS_KEYS, HSA_COVERAGE_KEYS } from "../../../../../src/facts/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { factQualification } from "../../../../../src/state/ca/540-2ez/qualification.js";
import { resolveScheduleCa540NRInfo } from "../../../../../src/state/ca/schedule-ca-540nr/resolveInfo.js";
import { resolveScheduleCaInfo } from "../../../../../src/state/ca/schedule-ca/resolveInfo.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

const KEY = CA_HSA_EARNINGS_KEYS.taxpayer;
const LINE_2B_C = "schedule-ca.0.line.2b_additions";
const LINE_3B_C = "schedule-ca.0.line.3b_additions";
const LINE_10_C = "schedule-ca.2.line.b10_additions";
const FORM_540_LINE_16 = "form-540.line.16_ca_adjustments_additions";
const FORM_540_LINE_17 = "form-540.line.17_ca_agi";

const earnings = (interest: number, dividends: number) =>
  withFacts(jisao.facts, [stated(KEY, { interest, dividends })]);
const withoutAnswer = () => jisao.facts.filter((fact) => fact.key !== KEY);

const scheduleCaMissing = (
  facts: ReadonlyArray<{ key: string; category: string; value: unknown }>,
  decisions = jisao.decisions,
) =>
  resolveScheduleCaInfo(makeResolverInputs({ facts, decisions })).missingInputs?.["schedule-ca"] ??
  [];

describe("HSA earnings on Schedule CA (540) lines 2b and 3b column C", () => {
  it("asks for the earnings while they are not stated, and lines 2b and 3b wait", () => {
    expect(scheduleCaMissing(withoutAnswer())).toContain(KEY);
    const result = run(withoutAnswer());
    expect(result.value(LINE_2B_C)).toBeUndefined();
    expect(result.gap(LINE_2B_C)).toBe(false);
    expect(result.value(LINE_3B_C)).toBeUndefined();
    expect(result.gap(LINE_3B_C)).toBe(false);
    expect(result.value(LINE_10_C)).toBeUndefined();
  });

  it("adds nothing when the earnings are 0", () => {
    expect(scheduleCaMissing(jisao.facts)).not.toContain(KEY);
    const base = run(withFacts(jisao.facts, [stated(KEY, { interest: 0, dividends: 0 })]));
    // The stated line 2b addition (600) stays; line 3b keeps its earlier gap.
    expect(base.value(LINE_2B_C)).toBe(600);
    expect(base.gap(LINE_3B_C)).toBe(true);
    expect(base.value(LINE_10_C)).toBeGreaterThan(0);
  });

  it("adds $2,000 of dividends to line 3b column C and to California AGI", () => {
    const base = run(earnings(0, 0));
    const after = run(earnings(0, 2000));
    expect(after.value(LINE_3B_C)).toBe(2000);
    expect(after.value(FORM_540_LINE_16)).toBe(Number(base.value(FORM_540_LINE_16)) + 2000);
    expect(after.value(FORM_540_LINE_17)).toBe(Number(base.value(FORM_540_LINE_17)) + 2000);
  });

  it("adds the interest to the stated line 2b amount, rounded once", () => {
    const after = run(earnings(150.4, 0));
    expect(after.value(LINE_2B_C)).toBe(750);
  });

  it("asks nothing when no one on the return has an HSA", () => {
    const files540 = { decisionKey: "decisions.scope.must_file_ca_540", decision: true };
    expect(scheduleCaMissing([], [files540] as typeof jisao.decisions)).not.toContain(KEY);
  });

  it("asks each spouse with an HSA on a joint return", () => {
    const decisions = [
      { decisionKey: "decisions.scope.must_file_ca_540", decision: true },
      { decisionKey: "decisions.scope.filing_status", decision: "married_filing_jointly" },
    ] as typeof jisao.decisions;
    const facts = [
      { key: HSA_COVERAGE_KEYS.coverageType, category: "hsa", value: "family" },
      { key: "hsa.spouse.coverage_type", category: "hsa", value: "family" },
    ];
    const missing = scheduleCaMissing(facts, decisions);
    expect(missing).toContain(CA_HSA_EARNINGS_KEYS.taxpayer);
    expect(missing).toContain(CA_HSA_EARNINGS_KEYS.spouse);
  });
});

describe("HSA earnings and Schedule CA (540NR)", () => {
  const nonresident = [
    { decisionKey: "decisions.scope.must_file_540nr", decision: true },
    { decisionKey: "decisions.scope.ca_residency", decision: "part_year" },
  ] as typeof jisao.decisions;
  const info = (facts: typeof jisao.facts) =>
    resolveScheduleCa540NRInfo(makeResolverInputs({ facts, decisions: nonresident }));

  it("asks for the earnings, then column E of the line the earnings reach", () => {
    expect(info(withoutAnswer()).missingInputs?.["schedule-ca-540nr"]).toContain(KEY);
    const asked = info(earnings(0, 2000)).californiaAmountLinesAsked ?? [];
    expect(asked).toContain("3b");
  });
});

describe("HSA earnings and Form 540 2EZ", () => {
  const reasonsWith = (facts: typeof jisao.facts) =>
    factQualification(makeResolverInputs({ facts, decisions: jisao.decisions }), undefined).reasons;
  const hsaReason = (reason: string) => reason.includes("HSA");

  it("earnings above 0 rule the form out; 0 does not", () => {
    expect(reasonsWith(earnings(0, 0)).some(hsaReason)).toBe(false);
    expect(reasonsWith(earnings(10, 0)).some(hsaReason)).toBe(true);
  });
});
