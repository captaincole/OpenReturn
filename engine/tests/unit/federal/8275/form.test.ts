/*
 * Form 8275 on a whole return: who files, what each copy prints, column (f)
 * read from the return, the gaps, and that a return with no disclosure
 * statement is unchanged. The synthetic ospenya scenario is the base.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../src/engine.js";
import {
  isDisclosureStatementFactKey,
  makeDisclosureStatementFactKey,
  type DisclosureStatementFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ospenyaScenario as base } from "../../../scenarios/synthetic/ospenya/index.js";
import { OWN_ITEMS } from "../../../scenarios/synthetic/ospenya/items.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const otherFacts = base.facts.filter((fact) => !isDisclosureStatementFactKey(fact.key));
const template = base.facts.find((fact) => isDisclosureStatementFactKey(fact.key))!;

const statement = (slug: string, value: DisclosureStatementFactValue): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeDisclosureStatementFactKey(slug),
  value,
});

const oneItem = (fields: Partial<(typeof OWN_ITEMS)[number]> = {}) => ({
  items: [{ ...OWN_ITEMS[2], ...fields }],
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8275-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-8275") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-8275") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const AMOUNT = (line: number) => `0.part1.${line}_amount_col_f`;
const P4 = (row: number) => `1.part4.explanations_row${row}`;

describe("Form 8275 who files", () => {
  it("files for a disclosure statement; a return with none files no form", () => {
    expect(evaluate(base.facts).files("form-8275")).toBe(true);
    expect(evaluate(otherFacts).files("form-8275")).toBe(false);
  });

  it("an explicit decision false wins over a statement", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_8275", false));
    expect(run.files("form-8275")).toBe(false);
  });

  it("an explicit decision true with no statement makes the content lines a gap", () => {
    const run = evaluate(otherFacts, withDecision("decisions.scope.must_file_8275", true));
    expect(run.files("form-8275")).toBe(true);
    expect(run.field("0.part1.1_item_or_group_col_b")).toMatchObject(UNSUPPORTED);
    expect(run.field(P4(1))).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.taxpayer_name")).toBe("Ospenya Brightwater");
  });

  it("a statement with an answer missing files and is listed until it is answered", () => {
    const incomplete = statement("own-items", oneItem({ explanation: "  ", amount: undefined }));
    const run = evaluate([...otherFacts, incomplete]);
    expect(run.files("form-8275")).toBe(true);
    expect(run.pending).toContain(makeDisclosureStatementFactKey("own-items"));
    expect(run.value("0.part2.1_detailed_explanation_row1")).toBeUndefined();
    expect(run.value(AMOUNT(1))).toBeUndefined();
    expect(run.value(P4(1))).toBeUndefined();
  });

  it("an empty statement and a malformed entity are missing answers", () => {
    const empty = statement("empty", { items: [] });
    const badEntity = statement("fund", {
      ...oneItem(),
      passThroughEntity: {
        nameAndAddress: "A Fund",
        identifyingNumber: "12-34",
        taxYearBegin: "2025-01-01",
        taxYearEnd: "12/31/2025",
      },
    });
    const run = evaluate([...otherFacts, empty, badEntity]);
    expect(run.pending).toEqual(
      expect.arrayContaining([
        makeDisclosureStatementFactKey("empty"),
        makeDisclosureStatementFactKey("fund"),
      ]),
    );
  });

  it("the scenario's complete statements wait for nothing", () => {
    expect(evaluate(base.facts).pending.filter(isDisclosureStatementFactKey)).toEqual([]);
  });
});

describe("Form 8275 column (f)", () => {
  it("an item that names a line reads it: Schedule 1 line 8z and Form 1040 line 2b", () => {
    const run = evaluate(base.facts);
    expect(run.value(AMOUNT(1))).toBe(run.value("0.line.8z", "schedule-1"));
    expect(run.value(AMOUNT(2))).toBe(run.value("line.2b", "form-1040"));
    expect(run.value(AMOUNT(1))).toBe(6500);
  });

  it("a named line that holds no amount is a gap", () => {
    const blankLine = statement("own-items", oneItem({ amountField: "schedule-1.0.line.8a" }));
    expect(evaluate([...otherFacts, blankLine]).field(AMOUNT(1))).toMatchObject(UNSUPPORTED);
    // A form that does not file on this return holds no line.
    const notFiled = statement("own-items", oneItem({ amountField: "schedule-b.0.line.4" }));
    expect(evaluate([...otherFacts, notFiled]).field(AMOUNT(1))).toMatchObject(UNSUPPORTED);
  });

  it("a stated amount rounds to whole dollars; a negative amount stays negative", () => {
    expect(
      evaluate([...otherFacts, statement("s", oneItem({ amount: 1234.5 }))]).value(AMOUNT(1)),
    ).toBe(1235);
    expect(
      evaluate([...otherFacts, statement("s", oneItem({ amount: -800 }))]).value(AMOUNT(1)),
    ).toBe(-800);
  });

  it("a named line of Form 8275 itself is not read: the amount is a missing answer", () => {
    const self = statement("s", oneItem({ amount: undefined, amountField: "form-8275.0.x" }));
    expect(evaluate([...otherFacts, self]).pending).toContain(makeDisclosureStatementFactKey("s"));
  });

  it("an item after line 6 whose named line holds no amount makes Part IV a gap", () => {
    const items = [
      ...OWN_ITEMS.slice(0, 6),
      { ...OWN_ITEMS[6], amountField: "schedule-1.0.line.8a" },
    ];
    const run = evaluate([...otherFacts, statement("own-items", { items })]);
    expect(run.field(P4(1))).toMatchObject(UNSUPPORTED);
    expect(run.value(AMOUNT(1))).toBe(6500);
  });

  it("Part IV text that needs more than 27 rows makes every row a gap", () => {
    const later = Array.from({ length: 14 }, () => OWN_ITEMS[5]);
    const run = evaluate([
      ...otherFacts,
      statement("own-items", { items: [...OWN_ITEMS.slice(0, 6), ...later] }),
    ]);
    for (const row of [1, 14, 27]) expect(run.field(P4(row))).toMatchObject(UNSUPPORTED);
    expect(run.value("0.part1.6_item_or_group_col_b")).toBe("Gift cards");
  });
});

describe("Form 8275 header", () => {
  it("the foreign entity lines print the statement's entity; the EIN keeps its dash", () => {
    const foreign = statement("own-items", {
      ...oneItem(),
      foreignEntity: {
        name: "Fjordline Holdings AS",
        ein: "98-0008275",
        referenceId: "FH-2025-01",
      },
    });
    const run = evaluate([...otherFacts, foreign]);
    expect(run.value("0.header.foreign_entity_name")).toBe("Fjordline Holdings AS");
    expect(run.value("0.header.foreign_entity_ein")).toBe("980008275");
    expect(run.value("0.header.foreign_entity_reference_id")).toBe("FH-2025-01");
  });

  /*
   * Law audit 8275-F2: "A reference ID number ... is required in item 1b(2)
   * only in cases where no EIN was entered in item 1b(1)"
   * (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b03), and
   * Form 8275 takes "the same reference ID number ... that is entered on the
   * information return" (irs-8275-inst-2025::sec::specific-instructions::b01).
   */
  it("an entity with an EIN and no reference ID number is complete", () => {
    const foreign = statement("own-items", {
      ...oneItem(),
      foreignEntity: { name: "Fjordline Holdings AS", ein: "98-0008275" },
    });
    const run = evaluate([...otherFacts, foreign]);
    expect(run.pending).not.toContain(makeDisclosureStatementFactKey("own-items"));
    expect(run.value("0.header.foreign_entity_reference_id")).toBeUndefined();
    expect(run.value("0.part2.1_detailed_explanation_row1")).toBeDefined();
  });

  it("an entity with neither an EIN nor a reference ID number asks for one", () => {
    const foreign = statement("own-items", {
      ...oneItem(),
      foreignEntity: { name: "Fjordline Holdings AS" },
    });
    const run = evaluate([...otherFacts, foreign]);
    expect(run.pending).toContain(makeDisclosureStatementFactKey("own-items"));
  });

  it("the foreign entity lines are blank for a statement with no entity", () => {
    expect(evaluate(base.facts).value("0.header.foreign_entity_name")).toBeUndefined();
  });
});

describe("Form 8275 copies", () => {
  /* Each copy's field values, evaluated as renderCopies does: the other forms' settled lines. */
  function copy(index: number, facts: TaxFactRow[] = base.facts) {
    const run = evaluate(facts);
    const form = run.result.forms.get("form-8275")!;
    const ctx = run.result.ctx;
    const shared: EvaluateFormSharedState = {
      fieldResults: new Map(),
      formMustFiles: new Map(),
      settling: true,
    };
    for (const [formId, other] of run.result.forms) {
      shared.formMustFiles.set(formId, other.mustFile);
      if (formId === "form-8275") continue;
      for (const each of other.fields) shared.fieldResults.set(each.fieldId, each.result);
    }
    const info = ctx.filingInfo && { ...ctx.filingInfo, form8275CopyIndex: index };
    const evaluated = evaluateForm("form-8275", { ...ctx, filingInfo: info }, catalog, shared);
    expect(form.mustFile.ok).toBe(true);
    return (id: string) => {
      const result = evaluated.fields.find((each) => each.fieldId === `form-8275.${id}`)?.result;
      return result?.ok ? result.value : undefined;
    };
  }

  it("the second copy prints the fund's item and Part III, line 4 e-file (line-4::b01)", () => {
    const second = copy(1);
    expect(second("0.part1.1_item_or_group_col_b")).toBe("RIC dividends");
    expect(second(AMOUNT(1))).toBe(1350);
    expect(second("0.part3.1_pass_through_entity_name_address")).toContain("Cascade");
    expect(second("0.part3.2_pass_through_entity_id")).toBe("000008275");
    expect(
      ["begin_month", "begin_day", "begin_year", "end_month", "end_day", "end_year"].map((box) =>
        second(`0.part3.3_tax_year_${box}`),
      ),
    ).toEqual(["11", "01", "2024", "10", "31", "2025"]);
    expect(second("0.part3.4_pass_through_irs_center")).toBe("e-file");
    expect(second("0.part1.2_item_or_group_col_b")).toBeUndefined();
    expect(second(P4(1))).toBeUndefined();
  });

  it("a service center prints when the entity did not e-file", () => {
    const fund = base.facts.find(
      (fact) => fact.key.endsWith("cascade-bond-fund") && isDisclosureStatementFactKey(fact.key),
    )!;
    const value = fund.value as DisclosureStatementFactValue;
    const paper = {
      ...fund,
      value: {
        ...value,
        passThroughEntity: { ...value.passThroughEntity!, efiled: false, irsCenter: "Ogden, UT" },
      },
    };
    const facts = base.facts.map((fact) => (fact === fund ? paper : fact));
    expect(copy(1, facts)("0.part3.4_pass_through_irs_center")).toBe("Ogden, UT");
  });

  it("the first copy leaves Part III blank", () => {
    expect(
      evaluate(base.facts).value("0.part3.1_pass_through_entity_name_address"),
    ).toBeUndefined();
  });
});

describe("Form 8275 with no statement changes nothing", () => {
  it("every other form's values are the same with and without the statements", () => {
    const withStatements = evaluate(base.facts).result;
    const without = evaluate(otherFacts).result;
    for (const [formId, form] of without.forms) {
      if (formId === "form-8275") continue;
      const other = withStatements.forms.get(formId)!;
      const values = (each: typeof form) =>
        each.fields.map((field) => [field.fieldId, field.result.ok ? field.result.value : null]);
      expect(values(other)).toEqual(values(form));
    }
  });
});
