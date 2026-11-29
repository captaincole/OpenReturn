/*
 * Form 8883 on a whole return: only the decision files it, the answers it asks
 * for, the year rules, the supplemental copy, and that it changes no other
 * line. The synthetic jahar scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  SPOUSE_KEYS,
  isSection338AllocationFactKey,
  makeSection338AllocationFactKey,
  type Section338AllocationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { deemedSaleYear, form8883Statement } from "../../../../src/federal/8883/figures.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { brenmoor, kestrel } from "../../../scenarios/synthetic/jahar/facts.js";
import { jaharScenario as base } from "../../../scenarios/synthetic/jahar/index.js";

const MUST_FILE = "decisions.scope.must_file_8883";
const isSection338 = (fact: TaxFactRow) => isSection338AllocationFactKey(fact.key);
const otherFacts = base.facts.filter((fact) => !isSection338(fact));
const template = base.facts.find(isSection338)!;
const otherDecisions = base.decisions.filter((each) => each.decisionKey !== MUST_FILE);

const allocation = (slug: string, value: Partial<Section338AllocationFactValue> = {}) => ({
  ...template,
  id: `f-${slug}`,
  key: makeSection338AllocationFactKey(slug),
  value: { ...brenmoor, ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const FILE = [...otherDecisions, decision(MUST_FILE, true)];

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = FILE) {
  const result = evaluateScenario({
    filing: { id: "form-8883-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra],
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8883");
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `form-8883.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const reason = (id: string) => {
    const found = field(id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  return { result, files, value, reason, pending: pendingInputs(result).pendingFacts };
}

const fieldsOf = (result: ReturnType<typeof evaluate>["result"], formId: string) =>
  Object.fromEntries(
    (result.forms.get(formId)?.fields ?? []).map((each) => [
      each.fieldId,
      JSON.stringify(each.result),
    ]),
  );

describe("Form 8883 who files", () => {
  it("files by the decision, with the fact's lines", () => {
    const run = evaluate([allocation("one")]);
    expect(run.files).toBe(true);
    expect(run.value("0.line.5d_agub_adsp")).toBe(9330000);
    expect(run.value("1.line.9_total_col_b")).toBe(9330000);
    expect(run.pending).toEqual([]);
  });

  it("does not file for a fact alone: whether the return carries it is Cade's question", () => {
    expect(evaluate([allocation("one")], otherDecisions).files).toBe(false);
  });

  it("files by the decision with no fact: every line is a named gap", () => {
    const run = evaluate([]);
    expect(run.files).toBe(true);
    expect(run.reason("0.line.5d_agub_adsp")).toMatch(/no section 338 fact/);
  });

  it("a malformed fact is a gap and is asked again", () => {
    const run = evaluate([allocation("bad", { recentlyPurchasedPercent: 0 })]);
    expect(run.reason("1.line.9_total_col_b")).toMatch(/Malformed/);
  });
});

describe("Form 8883 answers it asks for", () => {
  it("asks for the fact again while a line 6 to 8g answer is missing; the box is blank", () => {
    const run = evaluate([allocation("one", { targetInAffiliatedGroup: undefined })]);
    expect(run.pending).toContain(makeSection338AllocationFactKey("one"));
    expect(run.value("0.line.7_target_affiliated_group_yes")).toBeUndefined();
    expect(run.value("0.line.7_target_affiliated_group_no")).toBeUndefined();
  });

  it("8a's box after a No and 8g after a Yes to 8f are asked; 8g stays blank after a No", () => {
    const asked = evaluate([allocation("one", { controlledForeignCorporation: false })]);
    expect(asked.pending).toContain(makeSection338AllocationFactKey("one"));
    const pfic = evaluate([allocation("one", { passiveForeignInvestmentCompany: true })]);
    expect(pfic.pending).toContain(makeSection338AllocationFactKey("one"));
    const run = evaluate([allocation("one")]);
    expect(run.value("0.line.8g_pedigreed_qef_yes")).toBeUndefined();
    expect(run.value("0.line.8g_pedigreed_qef_no")).toBeUndefined();
  });

  it("a new target's AGUB waits for the nonrecently purchased stock answers", () => {
    const run = evaluate([allocation("one", { targetRole: "new_target" })]);
    expect(run.value("0.line.5d_agub_adsp")).toBeUndefined();
    expect(run.value("1.line.9_total_col_b")).toBeUndefined();
    expect(run.pending).toContain(makeSection338AllocationFactKey("one"));
  });

  it("a joint return asks whose SSN goes on line 1b; the spouse's prints when the fact names the spouse", () => {
    const spouse = (key: string, value: string, id: string): TaxFactRow => ({
      ...template,
      id,
      category: "identity",
      key,
      value,
    });
    const spouseFacts = [
      spouse(SPOUSE_KEYS.firstName, "Imra", "s1"),
      spouse(SPOUSE_KEYS.lastName, "Velkaran", "s2"),
      spouse(SPOUSE_KEYS.occupation, "Architect", "s3"),
      spouse(SPOUSE_KEYS.ssn, "400-00-8884", "s4"),
    ];
    const joint = [
      ...FILE.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
      decision("decisions.scope.filing_status", "married_filing_jointly"),
    ];
    const unnamed = evaluate([...spouseFacts, allocation("one")], joint);
    expect(unnamed.pending).toContain(makeSection338AllocationFactKey("one"));
    expect(unnamed.value("0.line.1b_filer_identifying_number")).toBeUndefined();
    const named = evaluate([...spouseFacts, allocation("one", { owner: "spouse" })], joint);
    expect(named.value("0.line.1b_filer_identifying_number")).toBe("400008884");
    expect(named.value("0.line.1a_filer_name")).toBe("Jahar Velkaran & Imra Velkaran");
  });

  it("a new target with none: AGUB adds the acquisition costs instead of taking off selling costs", () => {
    const run = evaluate([
      allocation("one", { targetRole: "new_target", nonrecentlyPurchasedPercent: 0 }),
    ]);
    expect(run.value("0.line.5d_agub_adsp")).toBe(8000000 + 120000 + 1450000);
    expect(run.value("0.line.1c_new_target")).toBe(true);
    expect(run.value("0.line.1c_old_target")).toBeUndefined();
  });
});

describe("Form 8883 year rules and copies", () => {
  it("the new target's year starts the day after the acquisition date", () => {
    expect(deemedSaleYear({ ...brenmoor, acquisitionDate: "2024-12-31" })).toBe(2024);
    expect(
      deemedSaleYear({ ...brenmoor, targetRole: "new_target", acquisitionDate: "2024-12-31" }),
    ).toBe(2025);
  });

  it("an original statement of another year is a gap on Part V", () => {
    const run = evaluate([allocation("one", { acquisitionDate: "2024-06-30" })]);
    expect(run.reason("1.line.9_total_col_b")).toMatch(/2024 return/);
  });

  it("a supplemental statement fills Part VI and leaves Part V blank (the second copy)", () => {
    const statement = form8883Statement({ key: "section_338.k", value: kestrel });
    expect(statement.gap).toBeUndefined();
    expect(statement.partIV?.line5d).toBe(3645000);
    expect(statement.supplemental?.change.VI_VII).toBe(333333);
    expect(statement.supplemental?.redetermined.VI_VII).toBe(960000);
    expect(statement.supplemental?.totalRedetermined).toBe(3645000);
    const run = evaluate([allocation("k", kestrel)]);
    expect(run.value("1.line.9_total_col_b")).toBeUndefined();
    expect(run.value("1.line.11_total_col_c")).toBe(3645000);
    expect(run.value("1.line.10_original_filing_year_form")).toBe("2023 Form 1040");
  });

  it("a supplemental statement for a 2025 deemed sale is a gap: the change belongs on line 5d", () => {
    const run = evaluate([allocation("k", { ...kestrel, acquisitionDate: "2025-03-31" })]);
    expect(run.reason("1.line.11_total_col_c")).toMatch(/Part VI is for an increase/);
  });
});

describe("Form 8883 changes no other line", () => {
  it("Form 1040 is the same with and without the form", () => {
    const withForm = evaluate(base.facts.filter(isSection338)).result;
    const without = evaluate([], otherDecisions).result;
    expect(fieldsOf(withForm, "form-1040")).toEqual(fieldsOf(without, "form-1040"));
  });
});
