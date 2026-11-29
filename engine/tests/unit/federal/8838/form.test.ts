/*
 * Form 8838 on a whole return: who files, what each copy prints, the cases the
 * engine does not print, and that a return with no gain recognition agreement
 * is unchanged. The synthetic paitar scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  SPOUSE_KEYS,
  isGainRecognitionAgreementFactKey,
  makeGainRecognitionAgreementFactKey,
  type GainRecognitionAgreementFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { paitarScenario as base } from "../../../scenarios/synthetic/paitar/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report (requiredInputs.test.ts). */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const otherFacts = base.facts.filter((fact) => !isGainRecognitionAgreementFactKey(fact.key));
const template = base.facts.find((fact) => isGainRecognitionAgreementFactKey(fact.key))!;
const baseValue = template.value as GainRecognitionAgreementFactValue;

const agreement = (
  slug: string,
  value: Partial<Record<keyof GainRecognitionAgreementFactValue, unknown>> = {},
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeGainRecognitionAgreementFactKey(slug),
  value: { ...baseValue, ...value },
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

const SEPARATE = withDecision("decisions.scope.filing_status", "married_filing_separately");

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8838-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-8838") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-8838") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const LINE_1 = [
  "0.line.1_tax_year_ended_month",
  "0.line.1_tax_year_ended_day",
  "0.line.1_tax_year_ended_year",
  "0.line.1_assess_by_month",
  "0.line.1_assess_by_day",
  "0.line.1_assess_by_year",
];

describe("Form 8838 who files", () => {
  it("files for a gain recognition agreement; not without one", () => {
    expect(evaluate(base.facts).files("form-8838")).toBe(true);
    expect(evaluate(otherFacts).files("form-8838")).toBe(false);
  });

  it("an explicit decision false wins over an agreement", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_8838", false));
    expect(run.files("form-8838")).toBe(false);
  });

  it("an explicit decision true with no agreement makes the content lines a gap", () => {
    const run = evaluate(otherFacts, withDecision("decisions.scope.must_file_8838", true));
    expect(run.files("form-8838")).toBe(true);
    expect(run.field("0.line.1_assess_by_year")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.5a_date_of_transfer")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.consenting_taxpayer_names")).toBe(
      "Paitar Corrimond & Liranne Corrimond",
    );
  });

  it("a spouse's agreement files on a joint return, not on a separate one", () => {
    const spouse = agreement("s", { owner: "spouse" });
    expect(evaluate([...otherFacts, spouse]).files("form-8838")).toBe(true);
    expect(evaluate([...otherFacts, spouse], SEPARATE).files("form-8838")).toBe(false);
  });

  it("an agreement with an answer missing files and is listed until it is answered", () => {
    const incomplete = agreement("p", { propertyDescription: "  ", transferDate: "March 2025" });
    const run = evaluate([...otherFacts, incomplete]);
    expect(run.files("form-8838")).toBe(true);
    expect(run.pending).toContain(makeGainRecognitionAgreementFactKey("p"));
    expect(run.value("0.line.5a_date_of_transfer")).toBeUndefined();
    expect(run.value("0.line.1_assess_by_year")).toBeUndefined();
    expect(run.value("0.line.5b_property_description_1")).toBeUndefined();
  });

  it("the scenario's complete agreement waits for nothing", () => {
    expect(evaluate(base.facts).pending.filter(isGainRecognitionAgreementFactKey)).toEqual([]);
  });
});

describe("Form 8838 header", () => {
  it("a joint return names both spouses and prints both numbers", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.header.consenting_taxpayer_names")).toBe(
      "Paitar Corrimond & Liranne Corrimond",
    );
    expect(String(run.value("0.header.identifying_number"))).toContain("8838");
    expect(String(run.value("0.header.spouse_ssn"))).toContain("8839");
    expect(run.value("0.header.street_address")).toBe("2716 Alderwood Terrace Unit 4B");
    expect(run.value("0.header.city_state_zip")).toBe("Seattle, WA 98115");
  });

  it("a separate return names the taxpayer alone and leaves the spouse's number blank", () => {
    const run = evaluate(base.facts, SEPARATE);
    expect(run.value("0.header.consenting_taxpayer_names")).toBe("Paitar Corrimond");
    expect(run.value("0.header.spouse_ssn")).toBeUndefined();
  });

  it("a joint return with the spouse's name missing leaves the names blank", () => {
    const noSpouseName = base.facts.filter((fact) => fact.key !== SPOUSE_KEYS.firstName);
    expect(evaluate(noSpouseName).value("0.header.consenting_taxpayer_names")).toBeUndefined();
  });
});

describe("Form 8838 lines", () => {
  it("line 1 runs to December 31, 2033 for the 2025 transfer", () => {
    const run = evaluate(base.facts);
    expect(LINE_1.map((id) => run.value(id))).toEqual([
      "December",
      "31",
      "2025",
      "December",
      "31",
      "2033",
    ]);
  });

  it("a later stated expiration date prints; an earlier one is a gap", () => {
    const later = evaluate([...otherFacts, agreement("p", { agreedExpirationDate: "2035-12-31" })]);
    expect(later.value("0.line.1_assess_by_year")).toBe("2035");
    expect(later.value("0.line.1_tax_year_ended_year")).toBe("2025");
    const early = evaluate([...otherFacts, agreement("p", { agreedExpirationDate: "2032-12-31" })]);
    for (const id of LINE_1.slice(3)) expect(early.field(id)).toMatchObject(UNSUPPORTED);
  });

  it("an expiration date before the minimum keeps the tax year ended: it comes from the transfer", () => {
    const early = evaluate([...otherFacts, agreement("p", { agreedExpirationDate: "2032-12-31" })]);
    expect(LINE_1.slice(0, 3).map((id) => early.value(id))).toEqual(["December", "31", "2025"]);
  });

  it("a transfer in another year makes line 1 a gap; item 5 still prints", () => {
    const run = evaluate([...otherFacts, agreement("p", { transferDate: "2023-05-01" })]);
    for (const id of LINE_1) expect(run.field(id)).toMatchObject(UNSUPPORTED);
    expect(run.value("0.line.5a_date_of_transfer")).toBe("05/01/2023");
  });

  it("5c without an identifying number prints the name alone", () => {
    const run = evaluate([
      ...otherFacts,
      agreement("p", { transfereeName: "Harrowmere Sensing plc", transfereeIdentifyingNumber: "" }),
    ]);
    expect(run.value("0.line.5c_transferee_name_id_1")).toBe("Harrowmere Sensing plc");
    expect(run.value("0.line.5c_transferee_name_id_2")).toBeUndefined();
  });

  it("a description longer than five rows makes every row of 5b a gap", () => {
    const long = Array.from({ length: 6 }, (_, index) => `Block ${index + 1} of shares.`).join(
      "\n",
    );
    const run = evaluate([...otherFacts, agreement("p", { propertyDescription: long })]);
    for (let row = 1; row <= 5; row += 1) {
      expect(run.field(`0.line.5b_property_description_${row}`)).toMatchObject(UNSUPPORTED);
    }
    expect(run.value("0.line.5c_transferee_name_id_1")).toBeDefined();
  });
});

describe("Form 8838 copies", () => {
  const spec = getFormSpec("form-8838");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  /* Each copy's field values, evaluated as renderCopies does. */
  function copies(facts: TaxFactRow[]) {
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
      return new Map(
        form.fields.map((each) => [each.fieldId, each.result.ok ? each.result.value : undefined]),
      );
    });
  }

  it("one copy for each agreement, in the order recorded", () => {
    const second = agreement("second", {
      owner: "spouse",
      transferDate: "2025-09-30",
      propertyDescription: "600 shares of Fernhollow Studio, Inc.",
      transfereeName: "Kestrelmark Holdings N.V.",
      transfereeIdentifyingNumber: undefined,
    });
    const forms = copies([...otherFacts, agreement("first"), second]);
    expect(forms).toHaveLength(2);
    expect(forms.map((form) => form.get("form-8838.0.line.5a_date_of_transfer"))).toEqual([
      "03/14/2025",
      "09/30/2025",
    ]);
    expect(forms[1].get("form-8838.0.line.5c_transferee_name_id_1")).toBe(
      "Kestrelmark Holdings N.V.",
    );
    expect(forms[1].get("form-8838.0.header.consenting_taxpayer_names")).toBe(
      "Paitar Corrimond & Liranne Corrimond",
    );
  });
});

describe("Form 8838 changes nothing else", () => {
  it("with no agreement, the form does not file and Form 1040 is the same", () => {
    const withAgreement = evaluate(base.facts);
    const without = evaluate(otherFacts);
    for (const line of ["line.1a", "line.9", "line.11a", "line.15", "line.24", "line.34"]) {
      expect(without.value(line, "form-1040")).toBe(withAgreement.value(line, "form-1040"));
    }
    expect(without.value("line.15", "form-1040")).toBe(132500);
  });
});
