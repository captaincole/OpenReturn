/*
 * Schedule 8812 for a bona fide resident of Puerto Rico, on a whole return:
 * line 2a, the Puerto Rico route to Part II-B (line 20 Next), line 21 with
 * Forms 499R-2/W-2PR, Credit Limit Worksheet B lines 6 and 7, and the Form
 * 1040 lines that read the same fact (line 12e, the main-home box). The
 * synthetic harnan scenario is the base. Sources: irs-1040s8-face-2025 Part I
 * and II, irs-1040s8-inst-2025 (bona-fide-residents-of-puerto-rico, line-21,
 * Credit Limit Worksheet B), irs-pub-501-2025::sec::residents-of-puerto-rico::b01.
 */

import { describe, expect, it } from "vitest";
import {
  PUERTO_RICO_RESIDENCE_KEY,
  type PuertoRicoResidenceFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { worksheetBLine14 } from "../../../../src/federal/schedule-8812/worksheetB.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { harnanScenario as base } from "../../../scenarios/synthetic/harnan/index.js";

const residenceFact = base.facts.find((fact) => fact.key === PUERTO_RICO_RESIDENCE_KEY)!;
const baseResidence = residenceFact.value as PuertoRicoResidenceFactValue;
const withoutResidence = base.facts.filter((fact) => fact.key !== PUERTO_RICO_RESIDENCE_KEY);

const withResidence = (value: Partial<Record<keyof PuertoRicoResidenceFactValue, unknown>>) => [
  ...withoutResidence,
  { ...residenceFact, value: { ...baseResidence, ...value } },
];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((row) => row.decisionKey !== key),
  decision(key, value),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-8812-puerto-rico", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const lines: Record<string, unknown> = {};
  for (const form of result.forms.values()) {
    for (const each of form.fields) if (each.result.ok) lines[each.fieldId] = each.result.value;
  }
  return { field, value, lines, info: result.filingInfo, pending: pendingInputs(result) };
}

const s8812 = (run: ReturnType<typeof evaluate>, id: string) => run.value("schedule-8812", id);
const LINE_2A = "0.line.2a_puerto_rico_income_excluded";
const LINE_3 = "0.line.3_modified_agi";
const LINE_10 = "0.line.10_excess_over_threshold";
const LINE_11 = "0.line.11_phaseout_amount";
const LINE_21 = "1.line.21_withheld_ss_medicare_taxes";
const LINE_23 = "1.line.23_total_lines_21_22";
const LINE_27 = "1.line.27_additional_child_tax_credit";
const UNSUPPORTED = { ok: false, unsupported: true };

describe("Schedule 8812 line 2a and the Puerto Rico route", () => {
  it("adds the excluded income on lines 2a, 2d and 3, and takes Part II-B (harnan)", () => {
    const run = evaluate(base.facts);
    expect([s8812(run, LINE_2A), s8812(run, "0.line.2d_total_excluded_income")]).toEqual([
      24600, 24600,
    ]);
    expect(s8812(run, LINE_3)).toBe(42600);
    // No Form 2555: line 2b is blank, not a gap.
    expect(run.field("schedule-8812", "0.line.2b_form_2555_lines_45_50")).not.toMatchObject(
      UNSUPPORTED,
    );
    expect(s8812(run, "0.line.2b_form_2555_lines_45_50")).toBeUndefined();
    // Line 16b is $3,400, under $5,100: "No. If you are a bona fide resident of Puerto Rico, go to line 21."
    expect(s8812(run, "1.line.20_line16b_at_least_5100_no")).toBe(true);
    // W-2 boxes 4 and 6 ($1,116 + $261) and Form 499R-2/W-2PR boxes 21 and 23 ($1,488 + $348).
    expect(s8812(run, LINE_21)).toBe(3213);
    expect(s8812(run, LINE_27)).toBe(3213);
    expect(run.value("form-1040", "line.28")).toBe(3213);
    expect(run.pending.pendingFacts).toEqual([]);
  });

  it("without residence: line 2a is blank, Part II-B is skipped and line 27 is line 20", () => {
    const run = evaluate(withoutResidence);
    expect(s8812(run, LINE_2A)).toBeUndefined();
    expect(s8812(run, LINE_3)).toBe(18000);
    expect([s8812(run, LINE_21), s8812(run, LINE_23)]).toEqual([undefined, undefined]);
    expect(s8812(run, LINE_27)).toBe(2325);
  });

  it("a resident with no Form 499R-2/W-2PR taxes still fills Part II-B; line 27 is line 20", () => {
    const run = evaluate(withResidence({ socialSecurityTaxWithheld: 0, medicareTaxWithheld: 0 }));
    expect(s8812(run, LINE_21)).toBe(1377);
    // Line 26 is the larger of line 20 ($2,325) and line 25 ($1,377).
    expect(s8812(run, "1.line.26_larger_of_line20_line25")).toBe(2325);
    expect(s8812(run, LINE_27)).toBe(2325);
  });

  it("prints a stated 0 on line 2a, and the full standard deduction stays", () => {
    const run = evaluate(withResidence({ excludedIncome: 0, excludedGrossIncome: 0 }));
    expect([s8812(run, LINE_2A), s8812(run, LINE_3)]).toEqual([0, 18000]);
    expect(run.value("form-1040", "line.12e")).toBe(31500);
  });
});

describe("line 10's published examples, with line 2a pushing line 3 over $400,000", () => {
  // irs-1040s8-face-2025::sec::face-part-i::b01: "if the result is $425, enter $1,000; if the result is $1,025, enter $2,000".
  it.each([
    [382425, 1000, 50],
    [383025, 2000, 100],
    [382000, 0, 0],
  ])("excluded income %i: line 10 %i, line 11 %i", (excluded, line10, line11) => {
    const run = evaluate(withResidence({ excludedIncome: excluded }));
    expect(s8812(run, LINE_3)).toBe(18000 + excluded);
    expect([s8812(run, LINE_10), s8812(run, LINE_11)]).toEqual([line10, line11]);
  });
});

describe("a residence fact with an amount missing", () => {
  it("asks for the fact; line 3 waits for line 2a", () => {
    const run = evaluate(withResidence({ excludedIncome: undefined }));
    expect(run.pending.pendingFacts).toContain(PUERTO_RICO_RESIDENCE_KEY);
    expect([s8812(run, LINE_2A), s8812(run, LINE_3)]).toEqual([undefined, undefined]);
  });

  it("asks for the fact; lines 21 and 23 wait for Form 499R-2/W-2PR", () => {
    const run = evaluate(withResidence({ medicareTaxWithheld: undefined }));
    expect(run.pending.pendingFacts).toContain(PUERTO_RICO_RESIDENCE_KEY);
    expect([s8812(run, LINE_21), s8812(run, LINE_23), s8812(run, LINE_27)]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe("Form 1040 with Puerto Rico income excluded", () => {
  it("shares the standard deduction by gross income (Pub. 501)", () => {
    // 31,500 × 18,000 / (18,000 + 24,600) = 13,309.86.
    expect(evaluate(base.facts).value("form-1040", "line.12e")).toBe(13310);
    expect(evaluate(withoutResidence).value("form-1040", "line.12e")).toBe(31500);
  });

  it("is a gap with itemized deductions, and with the gross income missing", () => {
    const itemized = evaluate(
      base.facts,
      withDecision("decisions.itemize_vs_standard", "itemized"),
    );
    expect(itemized.field("form-1040", "line.12e")).toMatchObject(UNSUPPORTED);
    const missing = evaluate(withResidence({ excludedGrossIncome: undefined }));
    expect(missing.field("form-1040", "line.12e")).toMatchObject(UNSUPPORTED);
  });

  /*
   * Law audit 1040-F2: a Puerto Rico home address alone leaves the box blank too,
   * as "The United States ... doesn't include Puerto Rico"
   * (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12).
   */
  it("leaves the main-home box blank for a resident, and for a Puerto Rico address without one", () => {
    const box = "header.main_home_us_over_half_year";
    expect(evaluate(base.facts).value("form-1040", box)).toBeUndefined();
    expect(evaluate(withoutResidence).value("form-1040", box)).toBeUndefined();
  });
});

describe("Credit Limit Worksheet B line 6 for a resident", () => {
  /*
   * Line 1 $4,900, line 2 $3,400, line 3 $18,000, line 5 $2,325. "No. If you
   * are a bona fide resident of Puerto Rico and line 5 above is less than line
   * 1 above, go to line 7" (credit-limit-worksheet-b-keep-for-your-records::b02).
   */
  it("goes to line 7 for a resident: line 14 is 4,900 − 3,213", () => {
    const run = evaluate(base.facts);
    expect(worksheetBLine14(run.lines, run.info)).toBe(1687);
  });

  it("enters -0- on line 11 without residence: line 14 is 4,900 − 2,325", () => {
    const run = evaluate(base.facts);
    expect(worksheetBLine14(run.lines, { ...run.info, puertoRicoResidence: undefined })).toBe(2575);
  });

  it("waits while Form 499R-2/W-2PR amounts are missing", () => {
    const run = evaluate(withResidence({ socialSecurityTaxWithheld: undefined }));
    expect(worksheetBLine14(run.lines, run.info)).toBeUndefined();
  });
});
