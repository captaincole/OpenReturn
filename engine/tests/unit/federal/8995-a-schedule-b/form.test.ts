/*
 * Schedule B (Form 8995-A) on a whole return, built on the fera scenario with no
 * SSTB: the two S corporations are aggregated. Form 8995-A does not take the
 * aggregation as one column yet, so their columns are a named gap.
 */

import { describe, expect, it } from "vitest";
import {
  makeQbiAggregationFactKey,
  makeSCorporationK1FactKey,
  type BusinessFactValue,
  type QbiAggregationFactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { ADVISORY_KEY, CLINIC_ID, WEALTH_ID } from "../../../scenarios/synthetic/fera/facts.js";
import { feraScenario as fera } from "../../../scenarios/synthetic/fera/index.js";

const FORM = "form-8995-a-schedule-b";
const CLINIC_KEY = makeSCorporationK1FactKey(CLINIC_ID);
const WEALTH_KEY = makeSCorporationK1FactKey(WEALTH_ID);
const AGGREGATION_KEY = makeQbiAggregationFactKey("practices");

/* Fera's businesses, none of them an SSTB. */
const noSstb: TaxFactRow[] = fera.facts.map((fact) => {
  if (fact.key === ADVISORY_KEY) {
    return { ...fact, value: { ...(fact.value as BusinessFactValue), specifiedService: false } };
  }
  if (fact.key !== CLINIC_KEY && fact.key !== WEALTH_KEY) return fact;
  const k1 = fact.value as SCorporationK1FactValue;
  return { ...fact, value: { ...k1, section199A: { ...k1.section199A, specifiedService: false } } };
});

const aggregation = (fields: Partial<QbiAggregationFactValue> = {}): TaxFactRow => ({
  id: "f-aggregation",
  userId: fera.userId,
  taxYear: fera.taxYear,
  category: "self_employment",
  key: AGGREGATION_KEY,
  value: {
    description: "Two practices run from one office with shared staff.",
    factors: ["shared_facilities_or_elements", "operated_in_coordination"],
    commonOwnership: true,
    changedFromPriorYear: false,
    businessKeys: [CLINIC_KEY, WEALTH_KEY],
    ...fields,
  },
  sourceNote: "Verbal, test",
  createdAt: "2026-11-28T00:00:00Z",
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-b-test", taxYear: 2025 },
    facts,
    decisions: fera.decisions,
  });
  const field = (fieldId: string) =>
    [...result.forms.values()]
      .flatMap((form) => form.fields)
      .find((each) => each.fieldId === fieldId)?.result;
  return {
    value: (fieldId: string) => {
      const found = field(fieldId);
      return found?.ok ? found.value : undefined;
    },
    reason: (fieldId: string) => {
      const found = field(fieldId);
      return found && !found.ok && found.unsupported ? found.reason : undefined;
    },
    files: () => {
      const mustFile = result.forms.get(FORM)?.mustFile;
      return mustFile?.ok === true && mustFile.value;
    },
    pending: pendingInputs(result).pendingFacts,
  };
}

describe("Schedule B (Form 8995-A): two S corporations aggregated", () => {
  const run = evaluate([...noSstb, aggregation()]);

  it("files as aggregation 1, with the description and the factors on line 1", () => {
    expect(run.files()).toBe(true);
    expect(run.value(`${FORM}.0.header.aggregation_number`)).toBe(1);
    expect(run.value(`${FORM}.0.line.1_aggregation_description_1`)).toContain("Two practices");
    expect(run.value(`${FORM}.0.line.2_aggregation_change_explanation_1`)).toBeUndefined();
  });

  it("line 3 has one row per business: QBI, W-2 wages and UBIA from the statements", () => {
    expect(run.value(`${FORM}.0.line.3_col_a_name_a`)).toBe("Lakeline Physical Therapy, Inc.");
    expect(run.value(`${FORM}.0.line.3_col_b_taxpayer_id_b`)).toBe("00-0089952");
    expect(run.value(`${FORM}.0.line.3_col_c_qbi_a`)).toBe(38400);
    expect(run.value(`${FORM}.0.line.3_col_d_w2_wages_b`)).toBe(8000);
    expect(run.value(`${FORM}.0.line.3_col_e_ubia_a`)).toBe(210000);
  });

  it("line 4 totals the rows", () => {
    expect(run.value(`${FORM}.0.line.4_total_qbi_col_c`)).toBe(38400 + 12600);
    expect(run.value(`${FORM}.0.line.4_total_w2_wages_col_d`)).toBe(92000 + 8000);
    expect(run.value(`${FORM}.0.line.4_total_ubia_col_e`)).toBe(210000 + 5000);
  });

  it("Form 8995-A takes the aggregated businesses as a named gap; the firm stands alone", () => {
    expect(run.reason("form-8995-a.0.line.2_b")).toContain("aggregation");
    expect(run.reason("form-8995-a.0.part1.business_c_aggregation")).toContain("aggregation");
    expect(run.value("form-8995-a.0.part1.business_a_aggregation")).toBe(false);
    expect(run.value("form-8995-a.0.line.2_a")).toBe(201203);
  });
});

describe("what the aggregation must meet", () => {
  it("an SSTB in the group makes lines 3 and 4 a gap (b13 item 2)", () => {
    const run = evaluate([...fera.facts, aggregation()]);
    expect(run.reason(`${FORM}.0.line.3_col_c_qbi_a`)).toContain("SSTB");
    expect(run.reason(`${FORM}.0.line.4_total_qbi_col_c`)).toContain("SSTB");
  });

  it("a changed aggregation asks for line 2's explanation, then prints it", () => {
    const open = evaluate([...noSstb, aggregation({ changedFromPriorYear: true })]);
    expect(open.pending).toContain(AGGREGATION_KEY);
    const explained = evaluate([
      ...noSstb,
      aggregation({ changedFromPriorYear: true, changeExplanation: "The wealth firm joined." }),
    ]);
    expect(explained.value(`${FORM}.0.line.2_aggregation_change_explanation_1`)).toBe(
      "The wealth firm joined.",
    );
  });

  it("a second aggregation is a gap: one Schedule B is filled", () => {
    const second = { ...aggregation(), id: "f-second", key: makeQbiAggregationFactKey("other") };
    const run = evaluate([...noSstb, aggregation(), second]);
    expect(run.reason(`${FORM}.0.header.aggregation_number`)).toContain("more than one");
  });
});

describe("no aggregation, nothing changes", () => {
  it("no Schedule B, and every Part I box 1(c) is unchecked", () => {
    const run = evaluate(noSstb);
    expect(run.files()).toBe(false);
    expect(run.value("form-8995-a.0.part1.business_b_aggregation")).toBe(false);
    expect(run.value("form-8995-a.0.line.2_b")).toBe(38400);
  });
});
