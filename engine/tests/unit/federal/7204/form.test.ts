/*
 * Form 7204 on a whole return: who files, what each copy prints, the cases the
 * engine does not print, and that a return with no contested tax is unchanged.
 * The synthetic weilin scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  isContestedForeignTaxKey,
  makeContestedForeignTaxKey,
  makeProvisionalCreditElectionKey,
  makeStatedForeignTaxKey,
  type ContestedForeignTaxValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import {
  GERMAN_CONTEST_SLUG,
  JAPAN_CONTEST_SLUG,
  germanContest,
} from "../../../scenarios/synthetic/weilin/facts.js";
import { weilinScenario as base } from "../../../scenarios/synthetic/weilin/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report (requiredInputs.test.ts). */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const GERMAN_KEY = makeContestedForeignTaxKey(GERMAN_CONTEST_SLUG);
const JAPAN_KEY = makeContestedForeignTaxKey(JAPAN_CONTEST_SLUG);
const electionKey = (contestKey: string) => makeProvisionalCreditElectionKey(contestKey);

const isContestOrElection = (key: string) =>
  isContestedForeignTaxKey(key) || key.endsWith(".provisional_credit_election");
const otherFacts = base.facts.filter((fact) => !isContestOrElection(fact.key));

const template = base.facts.find((fact) => fact.key === GERMAN_KEY)!;
const row = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  key,
  value,
});

/* The base facts with one fact's value replaced in place (or removed with undefined). */
function replaced(key: string, value: unknown): TaxFactRow[] {
  if (value === undefined) return base.facts.filter((fact) => fact.key !== key);
  return base.facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7204-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-7204") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-7204") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };

describe("Form 7204 who files (irs-7204-inst-2025::sec::who-must-file::b01)", () => {
  it("files for a contested tax whose election is true; nothing is pending", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-7204")).toBe(true);
    expect(run.pending).toEqual([]);
  });

  it("files no form when every election is false", () => {
    const facts = [
      ...otherFacts,
      ...base.facts.filter((fact) => isContestedForeignTaxKey(fact.key)),
      row(electionKey(GERMAN_KEY), false),
      row(electionKey(JAPAN_KEY), false),
    ];
    expect(evaluate(facts).files("form-7204")).toBe(false);
  });

  it("an election false keeps the contested tax off the credit: Form 1116 and Schedule 3 line 1 are gaps", () => {
    // irs-1116-inst-2025::sec::foreign-tax-redeterminations::b05: no credit until the contest is resolved.
    const run = evaluate(replaced(electionKey(JAPAN_KEY), false));
    expect(run.files("form-7204")).toBe(true);
    expect(run.field("1.line.35_foreign_tax_credit", "form-1116")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.1", "schedule-3")).toMatchObject(UNSUPPORTED);
    expect(run.pending).toEqual([]);
  });

  it("an election true or not answered leaves Form 1116 computed", () => {
    expect(evaluate(base.facts).value("1.line.35_foreign_tax_credit", "form-1116")).toBe(17276);
    const unanswered = evaluate(replaced(electionKey(JAPAN_KEY), undefined));
    expect(unanswered.value("1.line.35_foreign_tax_credit", "form-1116")).toBe(17276);
  });

  it("an election not answered yet files the form and lists the election", () => {
    const run = evaluate(replaced(electionKey(GERMAN_KEY), undefined));
    expect(run.files("form-7204")).toBe(true);
    expect(run.pending).toEqual([electionKey(GERMAN_KEY)]);
  });

  it("an explicit decision false wins over an election", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7204", false),
    ]);
    expect(run.files("form-7204")).toBe(false);
  });

  it("an explicit decision true with no contested tax makes item 6 a gap", () => {
    const run = evaluate(otherFacts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7204", true),
    ]);
    expect(run.files("form-7204")).toBe(true);
    expect(run.field("0.line.6d_country_code")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.consenting_taxpayer_names")).toBe(
      "Weilin Tamsworth & Odalys Tamsworth",
    );
  });

  it("with no Form 1116 the contested tax is not claimed, and item 6 is a gap", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_1116", false),
    ]);
    expect(run.files("form-7204")).toBe(true);
    expect(run.field("0.line.6e_amount_remitted_local_currency")).toMatchObject(UNSUPPORTED);
  });
});

describe("Form 7204 waits on its answers", () => {
  it("a missing answer inside the fact lists the fact and blanks only its line", () => {
    const incomplete = { ...germanContest, payorName: " ", country: "Germany" };
    const run = evaluate(replaced(GERMAN_KEY, incomplete));
    expect(run.pending).toEqual([GERMAN_KEY]);
    expect(run.value("0.line.6b_payor_name")).toBeUndefined();
    expect(run.value("0.line.6d_country_code")).toBeUndefined();
    expect(run.value("0.line.6c_contested_tax_reference_id")).toBeUndefined();
    expect(run.value("0.line.6b_payor_ein_or_reference_id")).toBe("400-00-7204");
  });

  it("a named stated foreign tax not recorded yet is listed, and line 6e waits", () => {
    const march = makeStatedForeignTaxKey("germany-assessment-march");
    const run = evaluate(replaced(march, undefined));
    expect(run.pending).toContain(march);
    expect(run.value("0.line.6e_amount_remitted_local_currency")).toBeUndefined();
    expect(run.value("0.line.6d_country_code")).toBe("GM");
  });
});

describe("Form 7204 gaps", () => {
  const withGerman = (value: Partial<ContestedForeignTaxValue>) =>
    evaluate(replaced(GERMAN_KEY, { ...germanContest, ...value }));

  it("a named key that is no stated foreign tax", () => {
    const run = withGerman({ foreignTaxKeys: ["account.broker.dividends"] });
    expect(run.field("0.line.6a_contest_description_1")).toMatchObject(UNSUPPORTED);
  });

  it("remittances paid to two countries", () => {
    const run = withGerman({
      foreignTaxKeys: [
        ...(germanContest.foreignTaxKeys ?? []),
        makeStatedForeignTaxKey("japan-wage-tax"),
      ],
    });
    expect(run.field("0.line.6d_country_code")).toMatchObject(UNSUPPORTED);
  });

  it("a remittance with no single date makes line 6e's dates a gap, not its total", () => {
    const run = withGerman({
      foreignTaxKeys: [makeStatedForeignTaxKey("germany-wage-tax")],
    });
    expect(run.value("0.line.6e_amount_remitted_local_currency")).toBe("EUR 14,000.00");
    expect(run.field("0.line.6e_remittance_details_continued")).toMatchObject(UNSUPPORTED);
  });

  it("an invalid calendar remittance date makes line 6e's dates a gap, not its total (7204-F1)", () => {
    const marchKey = makeStatedForeignTaxKey("germany-assessment-march");
    const march = base.facts.find((fact) => fact.key === marchKey)!;
    const run = evaluate(
      replaced(marchKey, { ...(march.value as object), datePaid: "13/45/2025" }),
    );
    expect(run.value("0.line.6e_amount_remitted_local_currency")).toBe("EUR 10,000.00");
    expect(run.field("0.line.6e_remittance_details_continued")).toMatchObject(UNSUPPORTED);
  });

  it("a cash-basis 2025 contest linking a non-2025 remittance makes Form 7204 item 6 and Form 1116 gaps (7204-F1)", () => {
    const marchKey = makeStatedForeignTaxKey("germany-assessment-march");
    const march = base.facts.find((fact) => fact.key === marchKey)!;
    const nextYear = evaluate(
      replaced(marchKey, { ...(march.value as object), datePaid: "01/15/2026" }),
    );
    expect(nextYear.field("0.line.6e_amount_remitted_local_currency")).toMatchObject(UNSUPPORTED);
    expect(nextYear.field("0.line.6d_country_code")).toMatchObject(UNSUPPORTED);
    expect(nextYear.field("1.line.35_foreign_tax_credit", "form-1116")).toMatchObject(UNSUPPORTED);
    expect(nextYear.field("0.line.1", "schedule-3")).toMatchObject(UNSUPPORTED);

    const priorYear = evaluate(
      replaced(marchKey, { ...(march.value as object), datePaid: "12/15/2024" }),
    );
    expect(priorYear.field("0.line.6e_amount_remitted_local_currency")).toMatchObject(UNSUPPORTED);
    expect(priorYear.field("1.line.35_foreign_tax_credit", "form-1116")).toMatchObject(UNSUPPORTED);
  });

  it("an accrual-basis 2025 contest may link a remittance dated outside 2025 (7204-F1)", () => {
    const marchKey = makeStatedForeignTaxKey("germany-assessment-march");
    const march = base.facts.find((fact) => fact.key === marchKey)!;
    const run = evaluate([
      ...replaced(marchKey, { ...(march.value as object), datePaid: "01/15/2026" }),
      row(FOREIGN_TAX_CREDIT_KEYS.claimAccrued, true),
    ]);
    expect(run.value("0.header.reason_accrual_basis")).toBe(true);
    expect(run.value("0.line.6e_amount_remitted_local_currency")).toBe("EUR 10,000.00");
    expect(run.value("0.line.6e_remittance_details_continued")).toBe(
      "Remitted 01/15/2026 (EUR 6,000.00); 09/15/2025 (EUR 4,000.00)",
    );
    expect(run.value("1.line.35_foreign_tax_credit", "form-1116")).toBe(17276);
  });

  it("a remittance key listed twice in one contest is a gap, not double-counted (7204-F2)", () => {
    const marchKey = makeStatedForeignTaxKey("germany-assessment-march");
    const run = withGerman({ foreignTaxKeys: [marchKey, marchKey] });
    expect(run.field("0.line.6e_amount_remitted_local_currency")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.6e_remittance_details_continued")).toMatchObject(UNSUPPORTED);
  });

  it("an invalid stated referenceId makes line 6c a gap while keeping other lines (7204-F3)", () => {
    for (const badId of ["202512-GM-01", "202512 GM001", "202512GM00001", " 202512GM001"]) {
      const run = withGerman({ referenceId: badId });
      expect(run.field("0.line.6c_contested_tax_reference_id")).toMatchObject(UNSUPPORTED);
      expect(run.value("0.line.6b_payor_name")).toBe("Weilin Tamsworth");
      expect(run.value("0.line.6d_country_code")).toBe("GM");
    }
  });

  it("a description longer than two rows", () => {
    const run = withGerman({ description: "Contest ".repeat(40) });
    expect(run.field("0.line.6a_contest_description_1")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.line.6b_payor_name")).toBe("Weilin Tamsworth");
  });

  it("the accrual box with Form 1116 box (k)", () => {
    const run = evaluate([...base.facts, row(FOREIGN_TAX_CREDIT_KEYS.claimAccrued, true)]);
    expect(run.value("0.header.reason_accrual_basis")).toBe(true);
    expect(run.value("0.header.reason_cash_basis")).toBeUndefined();
  });
});

describe("Form 7204 copies", () => {
  const spec = getFormSpec("form-7204");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  /* Each copy's field results, evaluated as renderCopies does. */
  function copyResults(facts: TaxFactRow[]) {
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    return Array.from({ length: count }, (_, index) => {
      const form = evaluateForm(
        spec.formId,
        {
          taxYear: base.taxYear,
          facts: makeFactsView(facts),
          decisions: makeDecisionsView(base.decisions),
          filingInfo: spec.copies?.select(filingInfo, index),
        },
        catalog,
      );
      return new Map(form.fields.map((each) => [each.fieldId, each.result]));
    });
  }

  /* Each copy's field values, evaluated as renderCopies does. */
  function copies(facts: TaxFactRow[]) {
    return copyResults(facts).map(
      (fields) =>
        new Map([...fields.entries()].map(([id, res]) => [id, res.ok ? res.value : undefined])),
    );
  }

  it("one copy for each contested tax, in the order recorded", () => {
    const forms = copies(base.facts);
    expect(forms).toHaveLength(2);
    const japan = forms[1];
    expect(japan.get("form-7204.0.line.6c_contested_tax_reference_id")).toBe("202512JA0001");
    expect(japan.get("form-7204.0.line.6d_country_code")).toBe("JA");
    expect(japan.get("form-7204.0.line.6b_payor_name")).toBe("Odalys Tamsworth");
    expect(japan.get("form-7204.0.line.6e_amount_remitted_local_currency")).toBe("JPY 500,000.00");
    expect(japan.get("form-7204.0.line.6e_remittance_details_continued")).toBe(
      "Remitted 11/20/2025",
    );
    expect(japan.get("form-7204.0.line.6a_contest_description_2")).toBe(
      "reinvestigation at the National Tax Tribunal.",
    );
  });

  it("a second contested tax of the same country takes the next counter", () => {
    const second = row(makeContestedForeignTaxKey("germany-wage-tax"), {
      ...germanContest,
      foreignTaxKeys: [makeStatedForeignTaxKey("germany-wage-tax")],
    });
    const forms = copies([...base.facts, second]);
    const ids = forms.map((form) => form.get("form-7204.0.line.6c_contested_tax_reference_id"));
    expect(ids).toEqual(["202512GM0001", "202512JA0001", "202512GM0002"]);
  });

  it("a stated foreign tax named by two contested taxes is a gap on the later one", () => {
    const twice = row(makeContestedForeignTaxKey("again"), germanContest);
    const forms = copies([...base.facts, twice]);
    expect(forms[2].get("form-7204.0.line.6d_country_code")).toBeUndefined();
    expect(forms[0].get("form-7204.0.line.6d_country_code")).toBe("GM");
  });

  it("two copies stating the same referenceId make line 6c a gap on the affected copies (7204-F3)", () => {
    const withDuplicateIds = base.facts.map((fact) => {
      if (fact.key === GERMAN_KEY) {
        return { ...fact, value: { ...germanContest, referenceId: "202512GM0001" } };
      }
      if (fact.key === JAPAN_KEY) {
        return {
          ...fact,
          value: { ...(fact.value as ContestedForeignTaxValue), referenceId: "202512gm0001" },
        };
      }
      return fact;
    });
    const extra = row(makeContestedForeignTaxKey("germany-wage-tax"), {
      ...germanContest,
      foreignTaxKeys: [makeStatedForeignTaxKey("germany-wage-tax")],
      referenceId: "202512GM0009",
    });
    const results = copyResults([...withDuplicateIds, extra]);
    expect(results[0].get("form-7204.0.line.6c_contested_tax_reference_id")).toMatchObject(
      UNSUPPORTED,
    );
    expect(results[1].get("form-7204.0.line.6c_contested_tax_reference_id")).toMatchObject(
      UNSUPPORTED,
    );
    expect(results[0].get("form-7204.0.line.6d_country_code")).toMatchObject({
      ok: true,
      value: "GM",
    });
    expect(results[1].get("form-7204.0.line.6d_country_code")).toMatchObject({
      ok: true,
      value: "JA",
    });
    expect(results[2].get("form-7204.0.line.6c_contested_tax_reference_id")).toMatchObject({
      ok: true,
      value: "202512GM0009",
    });
  });
});

describe("Form 7204 changes nothing else", () => {
  it("with no contested tax, the form does not file and Form 1040 is the same", () => {
    const withContests = evaluate(base.facts);
    const without = evaluate(otherFacts);
    expect(without.files("form-7204")).toBe(false);
    for (const line of ["line.9", "line.15", "line.20", "line.24", "line.34"]) {
      expect(without.value(line, "form-1040")).toBe(withContests.value(line, "form-1040"));
    }
    expect(without.value("1.line.35_foreign_tax_credit", "form-1116")).toBe(
      withContests.value("1.line.35_foreign_tax_credit", "form-1116"),
    );
  });
});
