/*
 * The two forms that read Form 7220: Form 3468 waits for the Form 7220 that
 * names a property claiming the increased PWA credit, and Form 4255 takes the
 * Form 7220 penalties on the line of the form that claims the credit
 * (7220/penalties.ts, DECISION 7220-5). The synthetic silviana return is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCreditRecaptureLineFactKey,
  makePwaFacilityFactKey,
  type PwaFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import {
  FACILITY_KEY,
  PROPERTY_KEY,
  PWA,
  SOLAR,
} from "../../../scenarios/synthetic/silviana/facts.js";
import { silvianaScenario as silviana } from "../../../scenarios/synthetic/silviana/index.js";

const LINE_1J = makeCreditRecaptureLineFactKey("1j");
const PART_VI_TOTAL = "10.part6.32_total_energy_credit";
const O3 = "2.part1.1j_form_3468_part_vi_col_o3";
const P3 = "2.part1.1j_form_3468_part_vi_col_p3";

const replaced = (key: string, value: unknown | undefined): TaxFactRow[] =>
  silviana.facts.flatMap((fact) =>
    fact.key !== key ? [fact] : value === undefined ? [] : [{ ...fact, value }],
  );
const withPwa = (value: Partial<PwaFacilityFactValue>) =>
  replaced(FACILITY_KEY, { ...PWA, ...value });

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-7220-joins", taxYear: 2025 },
    facts,
    decisions: silviana.decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  return {
    files: (formId: string) => {
      const found = form(formId);
      return found?.mustFile.ok ? found.mustFile.value : undefined;
    },
    value: (formId: string, id: string) => {
      const found = field(formId, id);
      return found?.ok ? found.value : undefined;
    },
    isGap: (formId: string, id: string) =>
      (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true,
    missing: (formId: string) => form(formId)?.missingInputs ?? [],
  };
}

describe("Form 3468 reads Form 7220", () => {
  it("the property's credit reaches Form 3800 when a Form 7220 names it", () => {
    const run = evaluate(silviana.facts);
    expect(run.value("form-3468", PART_VI_TOTAL)).toBe(720_000);
    expect(run.missing("form-3468")).toEqual([]);
  });

  it("without a Form 7220 the property waits for one, and no credit is figured", () => {
    const run = evaluate(replaced(FACILITY_KEY, undefined));
    expect(run.missing("form-3468")).toEqual([makePwaFacilityFactKey("pecan-solar")]);
    expect(run.value("form-3468", PART_VI_TOTAL)).toBeUndefined();
    expect(run.isGap("form-3468", PART_VI_TOTAL)).toBe(false);
  });

  it("a Form 7220 that names another credit fact does not cover the property", () => {
    const run = evaluate(withPwa({ creditFactKey: "investment_credit.property.other" }));
    expect(run.missing("form-3468")).toEqual([makePwaFacilityFactKey("pecan-solar")]);
  });

  it("a property that claims no increase needs no Form 7220", () => {
    const noIncrease = { ...SOLAR, facility: { ...SOLAR.facility, prevailingWage: "no" as const } };
    const facts = replaced(FACILITY_KEY, undefined).map((fact) =>
      fact.key === PROPERTY_KEY ? { ...fact, value: noIncrease } : fact,
    );
    const run = evaluate(facts);
    expect(run.missing("form-3468")).toEqual([]);
    expect(run.value("form-3468", PART_VI_TOTAL)).toBe(144_000);
  });
});

describe("Form 4255 reads Form 7220", () => {
  it("line 1j takes Part IV column (f) and Part III column (i)", () => {
    const run = evaluate(silviana.facts);
    expect(run.value("form-4255", O3)).toBe(5_000);
    expect(run.value("form-4255", P3)).toBe(2_000);
  });

  it("two facilities on the same line add up", () => {
    const second = {
      ...silviana.facts.find((fact) => fact.key === FACILITY_KEY)!,
      id: "f-second",
      key: makePwaFacilityFactKey("second-array"),
      value: { ...PWA, creditFactKey: undefined, apprentices: [] },
    };
    const run = evaluate([...silviana.facts, second]);
    expect(run.value("form-4255", O3)).toBe(10_000);
    expect(run.value("form-4255", P3)).toBe(2_000);
  });

  it("a penalty with no line fact waits for the line", () => {
    const run = evaluate(replaced(LINE_1J, undefined));
    expect(run.files("form-4255")).toBe(true);
    expect(run.missing("form-4255")).toEqual([LINE_1J]);
  });

  it("a stated penalty equal to the Form 7220 total is the same amount", () => {
    const line = {
      creditClaimed: 0,
      nonElectiveCreditAppliedToTax: 0,
      prevailingWagePenalty: 5_000,
    };
    const run = evaluate(replaced(LINE_1J, line));
    expect(run.value("form-4255", O3)).toBe(5_000);
  });

  it("a stated penalty that differs is a gap", () => {
    const line = {
      creditClaimed: 0,
      nonElectiveCreditAppliedToTax: 0,
      prevailingWagePenalty: 4_000,
    };
    const run = evaluate(replaced(LINE_1J, line));
    expect(run.isGap("form-4255", O3)).toBe(true);
  });

  it("a Form 7220 that waits for its penalties makes Form 4255 wait", () => {
    const run = evaluate(withPwa({ corrections: undefined }));
    expect(run.missing("form-4255")).toEqual([FACILITY_KEY]);
    expect(run.value("form-4255", O3)).toBeUndefined();
  });

  it("Form 7205 has no Form 4255 line: the stated penalty stays (7220-5)", () => {
    const line = {
      creditClaimed: 0,
      nonElectiveCreditAppliedToTax: 0,
      prevailingWagePenalty: 3_000,
    };
    const facts = withPwa({ claimedOn: "7205" }).map((fact) =>
      fact.key === LINE_1J ? { ...fact, value: line } : fact,
    );
    const run = evaluate(facts);
    expect(run.value("form-4255", O3)).toBe(3_000);
    expect(run.value("form-4255", P3)).toBeUndefined();
  });
});
