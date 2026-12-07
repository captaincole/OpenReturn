/*
 * Form 4255 on a whole return: who files, the gaps and waits, and where its
 * columns (q) and (r) land on Schedule 2. The synthetic liandrin scenario is
 * the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCreditRecaptureLineFactKey,
  makeCreditRecapturePropertyFactKey,
  makeEmissionsTierRecaptureFactKey,
  type CreditRecaptureLineFactValue,
  type EmissionsTierRecaptureFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { sum } from "../../../../src/money.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { liandrinScenario as base } from "../../../scenarios/synthetic/liandrin/index.js";

const isRecapture = (fact: TaxFactRow) => fact.key.startsWith("credit_recapture.");
const withoutRecapture = base.facts.filter((fact) => !isRecapture(fact));

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-4255-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value };
}

const SCHEDULE_2_PART_I = [
  "0.line.1d_recapture_net_epe_form4255",
  "0.line.1e_excessive_payments_epe_amount",
  "0.line.1f_20pct_ep_amount",
  "0.line.1y_other_additions_amount",
] as const;
const SCHEDULE_2_PART_II_FROM_4255 = [
  "1.line.17a_recapture_other_credits_amount",
  "1.line.17z_other_taxes_amount",
  "1.line.19_recapture_net_epe_form4255_line1d",
] as const;

describe("Form 4255 on a return", () => {
  it("no Form 4255 fact: the form does not file and its Schedule 2 lines are as before", () => {
    const { files, value, field } = evaluate(withoutRecapture);
    expect(files("form-4255")).toBe(false);
    for (const id of SCHEDULE_2_PART_I) expect(value("schedule-2", id)).toBeUndefined();
    expect(value("schedule-2", "1.line.19_recapture_net_epe_form4255_line1d")).toBeUndefined();
    // Blank: Schedule 2 has a rule for every line (no Form 4255, no other recapture or tax).
    expect(isGap(field("schedule-2", "1.line.17a_recapture_other_credits_amount"))).toBe(false);
    expect(isGap(field("schedule-2", "1.line.17z_other_taxes_amount"))).toBe(false);
    expect(value("schedule-2", "1.line.17a_recapture_other_credits_amount")).toBeUndefined();
    expect(value("schedule-2", "1.line.17z_other_taxes_amount")).toBeUndefined();
    expect(value("form-1040", "line.17")).toBeUndefined();
  });

  it("column (q) lands in Schedule 2 Part I and column (r) in Part II", () => {
    const { value } = evaluate(base.facts);
    const partI = SCHEDULE_2_PART_I.map((id) => value("schedule-2", id) as number);
    const partII = SCHEDULE_2_PART_II_FROM_4255.map((id) => value("schedule-2", id) as number);
    expect(sum(...partI)).toBe(value("form-4255", "2.part1.3_total_col_q"));
    expect(sum(...partII)).toBe(value("form-4255", "2.part1.3_total_col_r"));
  });

  it("Form 4255 alone files Schedule 2 and carries both columns to Form 1040", () => {
    // A $150,000 W-2: no Form 8959, so Form 4255 is the only Schedule 2 tax.
    const lowWage = base.facts.map((fact) =>
      fact.category === "wages"
        ? {
            ...fact,
            value: { ...(fact.value as object), box1: 150000, box3: 150000, box5: 150000 },
          }
        : fact,
    );
    const { files, value } = evaluate(lowWage);
    expect(files("form-8959")).toBe(false);
    expect(files("schedule-2")).toBe(true);
    expect(value("form-1040", "line.17")).toBe(29400);
    expect(value("form-1040", "line.23")).toBe(57950);
    const line22 = value("form-1040", "line.22") as number;
    expect(value("form-1040", "line.24")).toBe(line22 + 57950);
  });

  it("the explicit decision wins: false keeps it off, true with no fact is a gap", () => {
    const off = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_4255", false),
    ]);
    expect(off.files("form-4255")).toBe(false);
    expect(off.value("schedule-2", "0.line.1d_recapture_net_epe_form4255")).toBeUndefined();
    const on = evaluate(withoutRecapture, [
      ...base.decisions,
      decision("decisions.scope.must_file_4255", true),
    ]);
    expect(on.files("form-4255")).toBe(true);
    expect(isGap(on.field("form-4255", "0.part1.1b_form_3468_part_iii_col_a"))).toBe(true);
    expect(isGap(on.field("schedule-2", "0.line.1d_recapture_net_epe_form4255"))).toBe(true);
  });

  it("a property whose line has no fact waits for that line's answer", () => {
    const facts = base.facts.filter((fact) => fact.key !== makeCreditRecaptureLineFactKey("1b"));
    const { result, files, value } = evaluate(facts);
    expect(files("form-4255")).toBe(true);
    expect(value("form-4255", "0.part1.3_total_col_a")).toBeUndefined();
    expect(pendingInputs(result).pendingFacts).toContain(makeCreditRecaptureLineFactKey("1b"));
  });

  it("a line with nothing owed does not file the form", () => {
    const quiet: CreditRecaptureLineFactValue = {
      creditClaimed: 5000,
      nonElectiveCreditAppliedToTax: 5000,
    };
    const { files } = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1b"), quiet),
    ]);
    expect(files("form-4255")).toBe(false);
  });

  it("a fifth property adds to Part I and Schedule 2; the first copy's Part II keeps four", () => {
    const extra = base.facts.find(
      (fact) => fact.key === makeCreditRecapturePropertyFactKey("heat-pump"),
    )!;
    const { field, value } = evaluate([
      ...base.facts,
      { ...extra, id: "f-fifth", key: makeCreditRecapturePropertyFactKey("fifth") },
    ]);
    expect(isGap(field("form-4255", "3.part2.20_total_increase_in_tax"))).toBe(false);
    // The heat pump again: 2,000 more on line 1j, columns (h), (j) and (r).
    expect(value("form-4255", "3.part2.20_total_increase_in_tax")).toBe(30900);
    expect(value("form-4255", "0.part1.1j_form_3468_part_vi_col_h")).toBe(29350);
    expect(value("form-4255", "2.part1.3_total_col_r")).toBe(59950);
    expect(value("schedule-2", "1.line.17a_recapture_other_credits_amount")).toBe(45750);
  });

  it("a penalty alone lists its type on line 17z", () => {
    const penalty: CreditRecaptureLineFactValue = {
      creditClaimed: 0,
      nonElectiveCreditAppliedToTax: 0,
      prevailingWagePenalty: 700,
    };
    const { value } = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1n"), penalty),
    ]);
    expect(value("form-4255", "2.part1.1n_form_8908_col_o3")).toBe(700);
    expect(value("schedule-2", "1.line.17z_other_taxes_amount")).toBe(700);
    expect(value("schedule-2", "1.line.17z_other_taxes_description")).toBe("NPWA");
  });

  it("Worksheet 3 prevailing wage recapture with a column (f) carryover is a gap (4255-F1)", () => {
    const pwaOnlyCarryover: CreditRecaptureLineFactValue = {
      creditClaimed: 100000,
      nonElectiveCreditAppliedToTax: 0,
      prevailingWageRecaptures: [
        {
          description: "Solar project",
          credit: 100000,
          placedInService: "2024-01-15",
          failedOn: "2025-06-01",
        },
      ],
    };
    const allCarryover = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1j"), pwaOnlyCarryover),
    ]);
    expect(allCarryover.files("form-4255")).toBe(true);
    expect(isGap(allCarryover.field("form-4255", "1.part1.1j_form_3468_part_vi_col_j"))).toBe(true);
    expect(
      isGap(allCarryover.field("schedule-2", "1.line.17a_recapture_other_credits_amount")),
    ).toBe(true);

    // Partial carryover (e = 40,000, f = 60,000) with year-3 60% failure (recapture = 48,000) or small recapture also gaps.
    const partialCarryover = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1j"), {
        ...pwaOnlyCarryover,
        nonElectiveCreditAppliedToTax: 80000,
      }),
    ]);
    expect(isGap(partialCarryover.field("form-4255", "1.part1.1j_form_3468_part_vi_col_j"))).toBe(
      true,
    );

    // Zero recapture (>= 5 full years) with column (f) carryover is not a gap.
    const zeroRecapture = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1j"), {
        creditClaimed: 100000,
        nonElectiveCreditAppliedToTax: 40000,
        prevailingWageRecaptures: [
          {
            description: "Old solar project",
            credit: 100000,
            placedInService: "2020-01-01",
            failedOn: "2025-06-01",
          },
        ],
      }),
    ]);
    expect(zeroRecapture.files("form-4255")).toBe(false);
  });

  it("Part III emissions tier recapture with a column (f) carryover is a gap (4255-F1)", () => {
    const facility: EmissionsTierRecaptureFactValue = {
      designedEmissionsRate: "0.40 kg CO2e/kg H2",
      basis: 1000000,
      energyPercentage: 0.1,
    };
    const withCarryover = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1j"), {
        creditClaimed: 100000,
        nonElectiveCreditAppliedToTax: 0,
      } satisfies CreditRecaptureLineFactValue),
      row(makeEmissionsTierRecaptureFactKey("h2-plant"), facility),
    ]);
    expect(withCarryover.files("form-4255")).toBe(true);
    expect(isGap(withCarryover.field("form-4255", "1.part1.1j_form_3468_part_vi_col_j"))).toBe(
      true,
    );
    expect(
      isGap(withCarryover.field("schedule-2", "1.line.17a_recapture_other_credits_amount")),
    ).toBe(true);

    // Partial carryover even when Part III line 9 (20,000) <= column (e) (50,000) still gaps.
    const partialCarryover = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1j"), {
        creditClaimed: 100000,
        nonElectiveCreditAppliedToTax: 50000,
      } satisfies CreditRecaptureLineFactValue),
      row(makeEmissionsTierRecaptureFactKey("h2-plant"), facility),
    ]);
    expect(isGap(partialCarryover.field("form-4255", "1.part1.1j_form_3468_part_vi_col_j"))).toBe(
      true,
    );

    // No carryover (f = 0) and line 9 <= column (e) computes normally.
    const noCarryover = evaluate([
      ...withoutRecapture,
      row(makeCreditRecaptureLineFactKey("1j"), {
        creditClaimed: 100000,
        nonElectiveCreditAppliedToTax: 100000,
      } satisfies CreditRecaptureLineFactValue),
      row(makeEmissionsTierRecaptureFactKey("h2-plant"), facility),
    ]);
    expect(noCarryover.value("form-4255", "1.part1.1j_form_3468_part_vi_col_j")).toBe(20000);
    expect(noCarryover.value("schedule-2", "1.line.17a_recapture_other_credits_amount")).toBe(
      20000,
    );
  });
});
