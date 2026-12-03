/*
 * Who files Form 6251 by its own lines (irs-6251-inst-2025::sec::who-must-file::b01,
 * statements 1 and 4): "Form 6251, line 7, is greater than line 10", or "The total
 * of Form 6251, lines 2c through 3, is negative and line 7 would be greater than
 * line 10 if you didn't take into account lines 2c through 3". The tax itself is
 * "the excess (if any) of the tentative minimum tax ... over the regular tax"
 * (usc-26-2025::sec::s55::a). The returns start from alex: a single filer with the
 * standard deduction and no other reason to file the form.
 */

import { describe, expect, it } from "vitest";
import { INVESTMENT_INTEREST_KEYS, makeInterestFactKey } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { AmtInfo } from "../../../../src/federal/6251/adjustments.js";
import { form6251LinesVerdict } from "../../../../src/federal/6251/whoFilesByLines.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { ok, unsupported, type DerivationResult } from "../../../../src/types.js";
import { alexScenario as alex } from "../../../scenarios/alex/index.js";
import { weilinScenario } from "../../../scenarios/synthetic/weilin/index.js";
import { tcbUs004Scenario } from "../../../scenarios/tcb-us-004/index.js";

/* A 1099-INT: $21,000 of interest (AGI $100,000) and $400,000 of private activity bond interest. */
const bondInterest: TaxFactRow = {
  ...alex.facts.find((fact) => fact.category === "wages")!,
  id: "f-int",
  category: "investment_income",
  key: makeInterestFactKey("muni-fund"),
  value: { payerName: "Muni Fund", box1: 21000, box8: 400000, box9: 400000 },
  sourceNote: "1099-INT from Muni Fund (made up for this test).",
};

const mustFile6251 = (decision: boolean): AIDecisionRow => ({
  ...alex.decisions[0]!,
  id: "dec-6251",
  decisionKey: "decisions.scope.must_file_6251",
  decision,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = alex.decisions) {
  const result = evaluateScenario({
    filing: { id: alex.name, taxYear: alex.taxYear },
    facts,
    decisions,
  });
  const files = (formId: string) => result.forms.get(formId)?.mustFile;
  const line = (formId: string, fieldId: string) => {
    const field = result.forms
      .get(formId)
      ?.fields.find((candidate) => candidate.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  return { result, files, line };
}

describe("Form 6251 files when its line 7 is more than line 10 (statement 1)", () => {
  it("files with $400,000 of private activity bond interest and no other trigger", () => {
    const { files, line } = evaluate([...alex.facts, bondInterest]);
    expect(files("form-6251")).toMatchObject({ ok: true, value: true });
    // Line 4: $84,250 taxable income + $15,750 standard deduction + $400,000 (line 2g).
    expect(line("form-6251", "form-6251.0.line.4_alternative_minimum_taxable_income")).toBe(500000);
    expect(line("form-6251", "form-6251.0.line.6_amti_less_exemption")).toBe(411900);
    // 28% of $411,900 less $4,782.
    expect(line("form-6251", "form-6251.0.line.7_tax_on_line_6")).toBe(110550);
    const line10 = line("form-6251", "form-6251.0.line.10_regular_tax_less_credits") as number;
    const amt = line("form-6251", "form-6251.0.line.11_amt");
    expect(amt).toBe(110550 - line10);
    expect(line("schedule-2", "schedule-2.0.line.2_alternative_minimum_tax")).toBe(amt);
    expect(line("form-1040", "form-1040.line.17")).toBe(amt);
  });

  it("follows an explicit false decision", () => {
    const { files } = evaluate(
      [...alex.facts, bondInterest],
      [...alex.decisions, mustFile6251(false)],
    );
    expect(files("form-6251")).toMatchObject({ ok: true, value: false });
  });

  it("leaves the ordinary return as it was: no Form 6251, no Schedule 2, no new question", () => {
    const { result, files } = evaluate(alex.facts);
    expect(files("form-6251")).toMatchObject({ ok: true, value: false });
    expect(files("schedule-2")).toMatchObject({ ok: true, value: false });
    const pending = pendingInputs(result);
    expect(JSON.stringify(pending)).not.toContain("6251");
  });
});

describe("Form 6251 by its lines when the comparison is not settled", () => {
  const run = (scenario: typeof weilinScenario, facts = scenario.facts) =>
    evaluateScenario({
      filing: { id: scenario.name, taxYear: scenario.taxYear },
      facts,
      decisions: scenario.decisions,
    });

  it("files with a gap when line 7 is more than line 10 and Form 1116 needs its AMT copy", () => {
    const result = run(weilinScenario);
    expect(result.forms.get("form-6251")?.mustFile).toMatchObject({ ok: true, value: true });
    const line2 = result.forms
      .get("schedule-2")
      ?.fields.find(
        (candidate) => candidate.fieldId === "schedule-2.0.line.2_alternative_minimum_tax",
      );
    expect(line2?.result).toMatchObject({ ok: false, unsupported: true });
  });

  it("asks for last year's AMT investment interest carryover, then files by the answer", () => {
    const key = INVESTMENT_INTEREST_KEYS.amtDisallowedCarryover;
    const waiting = run(tcbUs004Scenario);
    expect(waiting.forms.get("form-6251")?.mustFile).toMatchObject({ ok: true, value: true });
    expect(pendingInputs(waiting).pendingFacts).toContain(key);

    const carryover: TaxFactRow = {
      ...tcbUs004Scenario.facts.find(
        (fact) => fact.key === INVESTMENT_INTEREST_KEYS.disallowedCarryover,
      )!,
      id: "f-amt-carryover",
      key,
    };
    const answered = run(tcbUs004Scenario, [...tcbUs004Scenario.facts, carryover]);
    expect(answered.forms.get("form-6251")?.mustFile).toMatchObject({ ok: true, value: false });
    expect(pendingInputs(answered).pendingFacts).not.toContain(key);
  });
});

/* Field results by id, for the verdict alone. */
const lookup =
  (values: Record<string, DerivationResult<unknown>>) =>
  (fieldId: string): DerivationResult<unknown> | undefined =>
    values[fieldId];
const amount = (value: number) => ok(value, "test", []);
const lineId = (short: string) => `form-6251.0.line.${short}`;
const SINGLE = { filingStatus: "single" } as AmtInfo;

describe("form6251LinesVerdict", () => {
  it("files when line 7 is more than line 10", () => {
    const fields = lookup({
      [lineId("7_tax_on_line_6")]: amount(110550),
      [lineId("10_regular_tax_less_credits")]: amount(13449),
    });
    expect(form6251LinesVerdict(fields, SINGLE)).toBe("files");
  });

  it("does not file when line 7 is 0, whatever line 10 is", () => {
    const fields = lookup({
      [lineId("1b_taxable_income_start")]: amount(50000),
      [lineId("7_tax_on_line_6")]: amount(0),
    });
    expect(form6251LinesVerdict(fields, SINGLE)).toBe("does_not_file");
  });

  it("waits while line 10 waits", () => {
    const fields = lookup({ [lineId("7_tax_on_line_6")]: amount(110550) });
    expect(form6251LinesVerdict(fields, SINGLE)).toBe("waits");
  });

  it("reports a gap on line 7", () => {
    const fields = lookup({
      [lineId("7_tax_on_line_6")]: unsupported("Form 2555 files."),
      [lineId("10_regular_tax_less_credits")]: amount(13449),
    });
    expect(form6251LinesVerdict(fields, SINGLE)).toBe("gap");
  });

  /*
   * Statement 4: line 4 is $340,000 with a stated -$150,000 depreciation adjustment
   * (line 2l), so line 7 is $65,750, below line 10 ($100,000 after a foreign tax
   * credit). Without line 2l, line 4 is $490,000, line 6 $401,900 and line 7 $107,750.
   */
  const statement4 = {
    [lineId("1b_taxable_income_start")]: amount(450000),
    [lineId("2a_taxes_or_standard_deduction")]: amount(40000),
    [lineId("2l_post_1986_depreciation")]: amount(-150000),
    [lineId("4_alternative_minimum_taxable_income")]: amount(340000),
    [lineId("6_amti_less_exemption")]: amount(251900),
    [lineId("7_tax_on_line_6")]: amount(65750),
    [lineId("10_regular_tax_less_credits")]: amount(100000),
  };

  it("files when lines 2c through 3 are negative and line 7 would be more than line 10 without them", () => {
    expect(form6251LinesVerdict(lookup(statement4), SINGLE)).toBe("files");
  });

  it("does not file when line 7 without lines 2c through 3 is still not more than line 10", () => {
    const fields = lookup({
      ...statement4,
      [lineId("10_regular_tax_less_credits")]: amount(107750),
    });
    expect(form6251LinesVerdict(fields, SINGLE)).toBe("does_not_file");
  });

  it("does not use statement 4 when lines 2c through 3 are not negative", () => {
    const fields = lookup({ ...statement4, [lineId("2l_post_1986_depreciation")]: amount(150000) });
    expect(form6251LinesVerdict(fields, SINGLE)).toBe("does_not_file");
  });
});
