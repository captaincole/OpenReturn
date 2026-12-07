/*
 * Schedule C (Form 1116) on a whole return: who files, the answers it waits
 * for, the second copy, the gaps, and that a return with none of its facts
 * does not change. The synthetic kaisel scenario is the base. The golden run
 * checks copy 0 only; this file checks the later copy.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../src/engine.js";
import {
  makeForeignTaxOriginalReturnKey,
  makeProvisionalCreditElectionKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { kaiselScenario as base } from "../../../scenarios/synthetic/kaisel/index.js";

const FORM = "form-1116-schedule-c";
const spec = getFormSpec(FORM);
let catalog: Catalog;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

const SCHEDULE_C_PREFIXES = [
  "foreign_tax_redetermination.",
  "foreign_tax_original_return.",
  "contested_foreign_tax.",
];
const isScheduleCFact = (fact: TaxFactRow) =>
  SCHEDULE_C_PREFIXES.some((prefix) => fact.key.startsWith(prefix));

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  return evaluateScenario({
    filing: { id: "schedule-c-1116-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
}

type Result = ReturnType<typeof evaluate>;
const files = (result: Result, formId: string) => {
  const form = result.forms.get(formId);
  return form?.mustFile.ok ? form.mustFile.value : undefined;
};
const resultOf = (result: Result, formId: string, id: string) =>
  result.forms.get(formId)?.fields.find((field) => field.fieldId === `${formId}.${id}`)?.result;
const value = (result: Result, formId: string, id: string) => {
  const found = resultOf(result, formId, id);
  return found?.ok ? found.value : undefined;
};
const isUnsupported = (result: Result, id: string) => {
  const found = resultOf(result, FORM, id);
  return found !== undefined && !found.ok && "unsupported" in found && found.unsupported === true;
};

/* Each copy's values, evaluated as renderCopies does. */
function copies(result: Result) {
  const shared: EvaluateFormSharedState = {
    fieldResults: new Map(),
    formMustFiles: new Map(),
    settling: true,
  };
  for (const [formId, form] of result.forms) {
    shared.formMustFiles.set(formId, form.mustFile);
    if (formId === FORM) continue;
    for (const field of form.fields) shared.fieldResults.set(field.fieldId, field.result);
  }
  const count = spec.copies?.count(result.filingInfo) ?? 1;
  return Array.from({ length: count }, (_, index) => {
    const ctx = { ...result.ctx, filingInfo: spec.copies?.select(result.filingInfo, index) };
    const form = evaluateForm(FORM, ctx, catalog, shared);
    return (id: string) => {
      const found = form.fields.find((field) => field.fieldId === `${FORM}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
  });
}

describe("Schedule C (Form 1116) who files", () => {
  it("files for a redetermination or a contested tax to report", () => {
    expect(files(evaluate(), FORM)).toBe(true);
    const contestsOnly = base.facts.filter(
      (fact) => !fact.key.startsWith("foreign_tax_redetermination."),
    );
    expect(files(evaluate(contestsOnly), FORM)).toBe(true);
  });

  it("an explicit decision false still wins", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_1116_schedule_c", false),
    ]);
    expect(files(run, FORM)).toBe(false);
  });

  it("a contest resolved before 2025 alone does not file it", () => {
    const old = base.facts
      .filter((fact) => !isScheduleCFact(fact) || fact.key === "contested_foreign_tax.japan-2024")
      .map((fact) =>
        fact.key === "contested_foreign_tax.japan-2024"
          ? { ...fact, value: { ...(fact.value as object), dateResolved: "10/01/2024" } }
          : fact,
      );
    expect(files(evaluate(old), FORM)).toBe(false);
  });

  it("a prior-year contested tax with provisional_credit_election=false does not file Schedule C or print in Part V (1116-schedule-c-F3)", () => {
    const contestKey = "contested_foreign_tax.japan-2024";
    const template = base.facts.find((fact) => fact.key === contestKey)!;
    const declined: TaxFactRow = {
      ...template,
      id: "f-declined-election",
      key: makeProvisionalCreditElectionKey(contestKey),
      value: false,
    };
    const onlyDeclined = [
      ...base.facts.filter((fact) => !isScheduleCFact(fact) || fact.key === contestKey),
      declined,
    ];
    expect(files(evaluate(onlyDeclined), FORM)).toBe(false);

    // When Schedule C files for redeterminations, the declined contest is omitted from Part V.
    const withDeclined = [...base.facts, declined];
    const run = evaluate(withDeclined);
    expect(files(run, FORM)).toBe(true);
    expect(value(run, FORM, "2.part5.row1_reference_id_number")).toBe("TA7204UK0007");
    expect(value(run, FORM, "2.part5.row2_reference_id_number")).toBe("KT7204GM0002");
    expect(value(run, FORM, "2.part5.row3_reference_id_number")).toBeUndefined();
  });

  it("an accrual-basis 2025 election for an earlier relation-back year (electionYear=2025) does not file 2025 Schedule C (1116-schedule-c-F4)", () => {
    const accrual2025 = base.facts
      .filter((fact) => !isScheduleCFact(fact) || fact.key === "contested_foreign_tax.germany-2023")
      .map((fact) =>
        fact.key === "contested_foreign_tax.germany-2023"
          ? { ...fact, value: { ...(fact.value as object), electionYear: 2025 } }
          : fact,
      );
    expect(files(evaluate(accrual2025), FORM)).toBe(false);
  });
});

describe("No Schedule C fact: nothing changes", () => {
  it("the form does not file and Form 1040 keeps every value", () => {
    const withFacts = evaluate();
    const without = evaluate(base.facts.filter((fact) => !isScheduleCFact(fact)));
    expect(files(without, FORM)).toBe(false);
    const lines = (result: Result) =>
      result.forms
        .get("form-1040")!
        .fields.map((field) => [field.fieldId, field.result.ok ? field.result.value : null]);
    expect(lines(without)).toEqual(lines(withFacts));
    expect(files(without, "form-1116")).toBe(false);
  });
});

describe("the answers it waits for", () => {
  it("lists a relation back year's earlier return that is not on file, and Part III waits", () => {
    const facts = base.facts.filter(
      (fact) => fact.key !== "foreign_tax_original_return.general.2023",
    );
    const run = evaluate(facts);
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([
      "foreign_tax_original_return.general.2023",
    ]);
    expect(value(run, FORM, "1.part3.row_b_2_redetermined_foreign_taxes")).toBeUndefined();
    expect(value(run, FORM, "1.part3.row_b_1_relation_back_year")).toBe("12/31/2023");
    expect(value(run, FORM, "1.part3.row_a_2_redetermined_foreign_taxes")).toBe(43952);
  });

  it("lists a redetermination fact with no rate, and its row's amounts wait", () => {
    const facts = base.facts.map((fact) =>
      fact.key === "foreign_tax_redetermination.thamesgate-2024-refund"
        ? { ...fact, value: { ...(fact.value as object), originalExchangeRate: "" } }
        : fact,
    );
    const run = evaluate(facts);
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([
      "foreign_tax_redetermination.thamesgate-2024-refund",
    ]);
    expect(value(run, FORM, "1.part2.row_a1_10_refund_us_dollars")).toBeUndefined();
    expect(value(run, FORM, "1.part2.row_a_subtotal_col_10_refund_us_dollars")).toBeUndefined();
    expect(value(run, FORM, "1.part2.row_a1_2a_payor_name")).toBe("Thamesgate Advisory LLP");
  });

  it("the scenario lists nothing", () => {
    expect(evaluate().filingInfo?.missingInputs?.[FORM]).toEqual([]);
  });

  it("lists a Part V section_901j or treaty_resourced contest missing categoryCountry and does not split a blank-country copy (1116-schedule-c-F6)", () => {
    const template = base.facts.find((fact) => fact.key === "contested_foreign_tax.germany-2023")!;
    for (const category of ["treaty_resourced", "section_901j"] as const) {
      const badContest: TaxFactRow = {
        ...template,
        id: `f-bad-${category}-contest`,
        key: `contested_foreign_tax.${category}-missing-country`,
        value: {
          ...(template.value as object),
          category,
          categoryCountry: undefined,
        },
      };
      const run = evaluate([...base.facts, badContest]);
      expect(run.filingInfo?.missingInputs?.[FORM]).toContain(badContest.key);
      expect(run.filingInfo?.form1116ScheduleC?.map((each) => each.copyId)).toEqual([
        "general",
        "treaty_resourced_gm",
      ]);
    }
  });

  it("Part IV reports otherAffectedYears, lists their missing original returns, and guards >2 affected years independently of Part III (1116-schedule-c-F2)", () => {
    const only2023 = base.facts
      .filter(
        (fact) =>
          !isScheduleCFact(fact) ||
          fact.key === "foreign_tax_redetermination.germany-2023-assessment" ||
          fact.key === "foreign_tax_original_return.general.2023",
      )
      .map((fact) =>
        fact.key === "foreign_tax_redetermination.germany-2023-assessment"
          ? { ...fact, value: { ...(fact.value as object), otherAffectedYears: ["12/31/2024"] } }
          : fact,
      );
    const missing2024 = evaluate(only2023);
    expect(missing2024.filingInfo?.missingInputs?.[FORM]).toContain(
      makeForeignTaxOriginalReturnKey("general", "2024"),
    );

    const orig2024 = base.facts.find(
      (fact) => fact.key === "foreign_tax_original_return.general.2024",
    )!;
    const complete = evaluate([...only2023, orig2024]);
    expect(complete.filingInfo?.missingInputs?.[FORM]).toEqual([]);
    expect(value(complete, FORM, "1.part3.row_a_1_relation_back_year")).toBe("12/31/2023");
    expect(value(complete, FORM, "1.part3.row_b_1_relation_back_year")).toBeUndefined();
    expect(value(complete, FORM, "1.part4.row_a_1_tax_year")).toBe("12/31/2024");
    expect(value(complete, FORM, "1.part4.row_a_3_us_tax_original_return")).toBe(41250);
    expect(value(complete, FORM, "1.part4.row_b_1_tax_year")).toBe("12/31/2023");
    expect(value(complete, FORM, "1.part4.row_b_3_us_tax_original_return")).toBe(36780);

    // Adding a third affected year (2022) to kaisel makes Part IV unsupported while Part III stays figured.
    const threeAffected = base.facts.map((fact) =>
      fact.key === "foreign_tax_redetermination.germany-2023-assessment"
        ? { ...fact, value: { ...(fact.value as object), otherAffectedYears: ["12/31/2022"] } }
        : fact,
    );
    const overflow = evaluate(threeAffected);
    expect(value(overflow, FORM, "1.part3.row_a_2_redetermined_foreign_taxes")).toBe(43952);
    expect(isUnsupported(overflow, "1.part4.row_a_1_tax_year")).toBe(true);
    expect(isUnsupported(overflow, "1.part4.row_a_3_us_tax_original_return")).toBe(true);

    // An invalid date in otherAffectedYears is flagged in missingInputs.
    const badAffectedDate = base.facts.map((fact) =>
      fact.key === "foreign_tax_redetermination.germany-2023-assessment"
        ? { ...fact, value: { ...(fact.value as object), otherAffectedYears: ["2022"] } }
        : fact,
    );
    expect(evaluate(badAffectedDate).filingInfo?.missingInputs?.[FORM]).toContain(
      "foreign_tax_redetermination.germany-2023-assessment",
    );
  });

  it("a contest resolved in 2026 prints as ongoing on 2025 Schedule C Part V with columns 8 to 10 blank (1116-schedule-c-F5)", () => {
    const facts = base.facts.map((fact) =>
      fact.key === "contested_foreign_tax.japan-2024"
        ? {
            ...fact,
            value: {
              ...(fact.value as object),
              resolved: true,
              dateResolved: "02/15/2026",
              taxRefunded: 400,
              additionalTaxPaid: 1783,
            },
          }
        : fact,
    );
    const run = evaluate(facts);
    expect(value(run, FORM, "2.part5.row1_contest_ongoing")).toBe(true);
    expect(value(run, FORM, "2.part5.row1_contest_resolved")).toBeUndefined();
    expect(value(run, FORM, "2.part5.row1_date_contest_resolved")).toBeUndefined();
    expect(value(run, FORM, "2.part5.row1_tax_refunded")).toBeUndefined();
    expect(value(run, FORM, "2.part5.row1_additional_tax_paid")).toBeUndefined();
  });
});

describe("the gaps", () => {
  it("Part III column 5 and Part IV columns 2 and 4 are the amended return: unsupported on each row", () => {
    const run = evaluate();
    for (const id of [
      "1.part3.row_a_5_ftc_after_redetermination",
      "1.part4.row_a_2_redetermined_us_tax",
      "1.part4.row_b_4_difference",
    ]) {
      expect(isUnsupported(run, id)).toBe(true);
    }
  });

  it("a taxpayer who credits taxes when paid has Part I and any Part II 2-year-rule deemed refund unsupported while keeping cash refunds (1116-schedule-c-F7)", () => {
    const run = evaluate(
      base.facts.filter((fact) => fact.key !== "foreign_tax_credit.claim_accrued"),
    );
    expect(isUnsupported(run, "0.part1.a1_col_10_tax_usd")).toBe(true);
    expect(isUnsupported(run, "1.part3.row_a_2_redetermined_foreign_taxes")).toBe(true);
    expect(value(run, FORM, "1.part2.row_a1_10_refund_us_dollars")).toBe(383);
    expect(isUnsupported(run, "1.part2.row_b1_10_refund_us_dollars")).toBe(true);
    expect(isUnsupported(run, "1.part2.row_b1_13_two_year_rule")).toBe(true);
    expect(isUnsupported(run, "1.part2.row_b_subtotal_col_10_refund_us_dollars")).toBe(true);
    expect(isUnsupported(run, "1.part3.row_b_2_redetermined_foreign_taxes")).toBe(true);

    // Cash-basis taxpayer with only a 2-year-rule deemed refund (no Part I increases).
    const onlyTwoYear = base.facts.filter(
      (fact) =>
        fact.key !== "foreign_tax_credit.claim_accrued" &&
        (!isScheduleCFact(fact) ||
          fact.key === "foreign_tax_redetermination.germany-2023-unpaid" ||
          fact.key === "foreign_tax_original_return.general.2023"),
    );
    const runOnly = evaluate(onlyTwoYear);
    expect(isUnsupported(runOnly, "1.part2.row_a1_10_refund_us_dollars")).toBe(true);
    expect(isUnsupported(runOnly, "1.part2.row_a1_13_two_year_rule")).toBe(true);
    expect(isUnsupported(runOnly, "1.part2.row_a_subtotal_col_10_refund_us_dollars")).toBe(true);
    expect(isUnsupported(runOnly, "1.part3.row_a_2_redetermined_foreign_taxes")).toBe(true);
  });
});

describe("the copies", () => {
  it("prints the general category first, then the treaty copy with its country on line i", () => {
    const [first, second] = copies(evaluate());
    expect(first!("0.header.box_d_general")).toBe(true);
    expect(first!("0.header.i_treaty_country_code")).toBeUndefined();
    expect(second!("0.header.box_f_treaty_resourced")).toBe(true);
    expect(second!("0.header.box_d_general")).toBeUndefined();
    expect(second!("0.header.i_treaty_country_code")).toBe("GM");
    // 640 euros at 0.9243: 692.42 → 692; 2,310 − 692 = 1,618.
    expect([
      second!("1.part2.row_a1_10_refund_us_dollars"),
      second!("1.part2.row_a1_12_revised_tax_paid"),
    ]).toEqual([692, 1618]);
    expect(second!("1.part3.row_a_2_redetermined_foreign_taxes")).toBe(1618);
    expect(second!("0.part1.a1_col_10_tax_usd")).toBeUndefined();
    expect(second!("2.part5.row1_provisional_credit_amount")).toBeUndefined();
  });

  it("binds every field of the catalog", () => {
    const form = evaluate().forms.get(FORM)!;
    expect(catalog.getFields(FORM)).toHaveLength(256);
    expect(form.fields).toHaveLength(256);
    const unbound = form.fields.filter(
      (field) =>
        !field.result.ok &&
        "reason" in field.result &&
        String(field.result.reason).startsWith("No binding registered"),
    );
    expect(unbound.map((field) => field.fieldId)).toEqual([]);
  });
});
