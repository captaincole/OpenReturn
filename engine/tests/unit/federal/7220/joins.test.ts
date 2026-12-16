/*
 * The two forms that read Form 7220: Form 3468 waits for the Form 7220 that
 * names a property claiming the increased PWA credit, and Form 4255 takes the
 * Form 7220 penalties on the line of the form that claims the credit
 * (7220/penalties.ts, DECISION 7220-5); no penalty is dropped in silence. The synthetic silviana return is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCreditRecaptureLineFactKey,
  makePwaFacilityFactKey,
  type PwaFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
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

/* A second facility, under its own key, that covers no Form 3468 property. */
const another = (slug: string, value: Partial<PwaFacilityFactValue>): TaxFactRow => ({
  ...silviana.facts.find((fact) => fact.key === FACILITY_KEY)!,
  id: `f-${slug}`,
  key: makePwaFacilityFactKey(slug),
  value: { ...PWA, creditFactKey: undefined, ...value },
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = silviana.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7220-joins", taxYear: 2025 },
    facts,
    decisions,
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

  it("a Form 7220 at the key the property waits for covers it with no creditFactKey", () => {
    const run = evaluate(withPwa({ creditFactKey: undefined }));
    expect(run.missing("form-3468")).toEqual([]);
    expect(run.value("form-3468", PART_VI_TOTAL)).toBe(720_000);
  });

  it("under 1 MW (line 7a) the increase needs no Form 7220: 0.8 MW, $1,000,000 basis, $300,000", () => {
    const small = {
      ...SOLAR,
      facility: {
        ...SOLAR.facility,
        netOutputUnder1Mw: "yes" as const,
        capacity: { solar: { dcKw: 950, acKw: 800 } },
      },
      credit: {
        part: "energy" as const,
        investment: {
          property: {
            section: "solar" as const,
            basis: 1_000_000,
            kind: "electricity_or_heat" as const,
          },
        },
      },
    };
    const facts = replaced(FACILITY_KEY, undefined).map((fact) =>
      fact.key === PROPERTY_KEY ? { ...fact, value: small } : fact,
    );
    const run = evaluate(facts);
    expect(run.missing("form-3468")).toEqual([]);
    expect(run.value("form-3468", PART_VI_TOTAL)).toBe(300_000);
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

  it("Form 7205: line 1o takes both penalties, with no line fact (7220-5)", () => {
    const run = evaluate([...silviana.facts, another("lab-building", { claimedOn: "7205" })]);
    expect(run.missing("form-4255")).toEqual([]);
    expect(run.value("form-4255", "2.part1.1o_form_7205_col_o3")).toBe(5_000);
    expect(run.value("form-4255", "2.part1.1o_form_7205_col_p3")).toBe(2_000);
  });

  it("Form 8908: line 1n takes the $5,000 penalty; no Part III, so no column (p)", () => {
    const run = evaluate([...silviana.facts, another("homes", { claimedOn: "8908" })]);
    expect(run.value("form-4255", "2.part1.1n_form_8908_col_o3")).toBe(5_000);
    expect(run.value("form-4255", O3)).toBe(5_000);
  });

  it("a Form 7220 that does not file sends nothing to Form 4255", () => {
    const decisions = [
      ...silviana.decisions,
      decisionRow({
        userId: silviana.userId,
        taxYear: 2025,
        key: "decisions.scope.must_file_7220",
        decision: false,
        rationale: "test",
      }),
    ];
    const run = evaluate(silviana.facts, decisions);
    expect(run.files("form-7220")).toBe(false);
    expect(run.files("form-4255")).toBe(false);
    expect(run.value("form-4255", O3)).toBeUndefined();
    // Nor does it cover the property: the increased credit is a gap, not $720,000.
    expect(run.isGap("form-3468", PART_VI_TOTAL)).toBe(true);
    expect(run.missing("form-3468")).toEqual([]);
  });

  it("a stated penalty on a line Form 7220 reaches with $0 is a gap too", () => {
    const line = {
      creditClaimed: 0,
      nonElectiveCreditAppliedToTax: 0,
      prevailingWagePenalty: 3_000,
    };
    const none = withPwa({ corrections: [], apprentices: [] }).map((fact) =>
      fact.key === LINE_1J ? { ...fact, value: line } : fact,
    );
    expect(evaluate(none).isGap("form-4255", O3)).toBe(true);
    const zeroStated = { ...line, prevailingWagePenalty: 0 };
    const agrees = withPwa({ corrections: [], apprentices: [] }).map((fact) =>
      fact.key === LINE_1J ? { ...fact, value: zeroStated } : fact,
    );
    expect(evaluate(agrees).isGap("form-4255", O3)).toBe(false);
  });

  it("a line 6 form that does not fit the Form 3468 property is a gap on both forms", () => {
    const run = evaluate(withPwa({ claimedOn: "3468_part_v" }));
    expect(run.isGap("form-3468", PART_VI_TOTAL)).toBe(true);
    expect(run.isGap("form-4255", O3)).toBe(true);
  });

  it("a penalty Part IV does not report (7220-2) is a gap on Form 4255, not dropped", () => {
    const old = another("old-48c", {
      claimedOn: "3468_part_iii",
      placedInService: "2023-06-01",
      alterationsOrRepairs: true,
    });
    const run = evaluate([...silviana.facts, old]);
    expect(run.isGap("form-4255", O3)).toBe(true);
  });
});
