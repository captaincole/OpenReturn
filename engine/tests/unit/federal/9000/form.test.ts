/*
 * Form 9000 on a whole return: who files, the header, the boxes, the
 * spouse's copy, the waits and the gaps. The synthetic vilnar scenario is the
 * base; without its two answers nothing else on the return changes.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import { ALTERNATIVE_MEDIA_KEYS } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { FEDERAL_FORMS } from "../../../../src/federal/index.js";
import { evaluateScenario } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { vilnarScenario as base } from "../../../scenarios/synthetic/vilnar/index.js";

const FORM = "form-9000";
const NAME = "form-9000.0.header.taxpayer_name";
const SSN_FIELD = "form-9000.0.header.ssn";
const BOXES = [
  "form-9000.0.line.1_format_00_standard_print",
  "form-9000.0.line.1_format_01_large_print",
  "form-9000.0.line.1_format_02_braille",
  "form-9000.0.line.1_format_03_audio_mp3",
  "form-9000.0.line.1_format_04_plain_text",
  "form-9000.0.line.1_format_05_braille_ready",
];
const ADDRESS = [
  "form-9000.0.header.street_address",
  "form-9000.0.header.apt_number",
  "form-9000.0.header.city_state_zip",
  "form-9000.0.header.foreign_country_name",
  "form-9000.0.header.foreign_province_state_county",
  "form-9000.0.header.foreign_postal_code",
];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with each fact for a key replaced (undefined drops it). */
function factsWith(changes: Record<string, unknown>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

const NO_REQUEST = {
  [ALTERNATIVE_MEDIA_KEYS.taxpayer]: undefined,
  [ALTERNATIVE_MEDIA_KEYS.spouse]: undefined,
};

/* Decisions with one replaced or added. */
function decisionsWith(key: string, value: unknown): AIDecisionRow[] {
  return [...base.decisions.filter((row) => row.decisionKey !== key), decision(key, value)];
}

function evaluate(facts: TaxFactRow[] = base.facts, decisions = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-9000-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId)!;
  const field = (formId: string, fieldId: string) =>
    form(formId).fields.find((candidate) => candidate.fieldId === fieldId)?.result;
  const value = (formId: string, fieldId: string) => {
    const found = field(formId, fieldId);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const mustFile = form(formId).mustFile;
    return mustFile.ok && mustFile.value === true;
  };
  return { result, form, field, value, files };
}

const checkedBoxes = (run: ReturnType<typeof evaluate>) =>
  BOXES.filter((id) => run.value(FORM, id) === true);

describe("who files (irs-9000-form-2025::sec::who-can-file::b01)", () => {
  it("vilnar: both spouses ask, so the form files with two copies", () => {
    const run = evaluate();
    expect(run.files(FORM)).toBe(true);
    expect(run.result.filingInfo.form9000Filers).toEqual([
      { owner: "taxpayer", format: "braille" },
      { owner: "spouse", format: "audio_mp3" },
    ]);
    const spec = FEDERAL_FORMS.find((candidate) => candidate.formId === FORM)!;
    expect(spec.copies?.count(run.result.filingInfo)).toBe(2);
  });

  it("nobody asks: no Form 9000", () => {
    expect(evaluate(factsWith(NO_REQUEST)).files(FORM)).toBe(false);
  });

  it("standard print still files: it cancels an earlier election (::line-1::b01)", () => {
    const run = evaluate(
      factsWith({
        [ALTERNATIVE_MEDIA_KEYS.taxpayer]: "standard_print",
        [ALTERNATIVE_MEDIA_KEYS.spouse]: undefined,
      }),
    );
    expect(run.files(FORM)).toBe(true);
    expect(checkedBoxes(run)).toEqual(["form-9000.0.line.1_format_00_standard_print"]);
  });

  it("the explicit decision false wins over the answers", () => {
    const run = evaluate(base.facts, decisionsWith("decisions.scope.must_file_9000", false));
    expect(run.files(FORM)).toBe(false);
  });

  it("the explicit decision true with no format waits for the taxpayer's answer", () => {
    const run = evaluate(
      factsWith(NO_REQUEST),
      decisionsWith("decisions.scope.must_file_9000", true),
    );
    expect(run.files(FORM)).toBe(true);
    expect(run.form(FORM).missingInputs).toEqual([ALTERNATIVE_MEDIA_KEYS.taxpayer]);
    for (const id of BOXES) expect(run.value(FORM, id)).toBeUndefined();
    expect(run.value(FORM, NAME)).toBeUndefined();
  });

  it("a spouse's answer on a separate return files no form for the spouse", () => {
    const facts = factsWith({ [ALTERNATIVE_MEDIA_KEYS.taxpayer]: undefined });
    const run = evaluate(
      facts,
      decisionsWith("decisions.scope.filing_status", "married_filing_separately"),
    );
    expect(run.files(FORM)).toBe(false);
  });
});

describe("the first copy (vilnar: Vilnar, braille)", () => {
  const run = evaluate();

  it("name and SSN of the electing person, as on the return (::department-of-the-treasury::b01)", () => {
    expect(run.value(FORM, NAME)).toBe("Vilnar Thornquist");
    expect(run.value(FORM, SSN_FIELD)).toBe("400009000");
  });

  it("line 1: only the braille box is checked; the other five are unchecked", () => {
    expect(BOXES.map((id) => run.value(FORM, id))).toEqual([
      false,
      false,
      true,
      false,
      false,
      false,
    ]);
  });

  it("the address is blank: it is filled only when the form is filed by itself", () => {
    for (const id of ADDRESS) {
      const result = run.field(FORM, id);
      expect(result?.ok).toBe(false);
      expect((result as { unsupported?: boolean }).unsupported).toBeUndefined();
    }
  });
});

describe("the spouse's copy", () => {
  it("copy 2 is Maelis's, with the audio box", () => {
    const run = evaluate();
    const spec = FEDERAL_FORMS.find((candidate) => candidate.formId === FORM)!;
    const info = spec.copies!.select(run.result.filingInfo, 1);
    const copy = evaluateForm(FORM, { ...run.result.ctx, filingInfo: info }, catalog);
    const valueOf = (id: string) => {
      const result = copy.fields.find((candidate) => candidate.fieldId === id)?.result;
      return result?.ok ? result.value : undefined;
    };
    expect(valueOf(NAME)).toBe("Maelis Thornquist");
    expect(valueOf(SSN_FIELD)).toBe("400009001");
    expect(BOXES.map(valueOf)).toEqual([false, false, false, true, false, false]);
  });

  it("only the spouse asks: the first copy is the spouse's", () => {
    const run = evaluate(factsWith({ [ALTERNATIVE_MEDIA_KEYS.taxpayer]: undefined }));
    expect(run.value(FORM, NAME)).toBe("Maelis Thornquist");
    expect(run.value(FORM, SSN_FIELD)).toBe("400009001");
    expect(checkedBoxes(run)).toEqual(["form-9000.0.line.1_format_03_audio_mp3"]);
  });
});

describe("the gaps", () => {
  it("a stated format with no box is unsupported on each box, not blank", () => {
    const run = evaluate(factsWith({ [ALTERNATIVE_MEDIA_KEYS.taxpayer]: "sign_language" }));
    expect(run.files(FORM)).toBe(true);
    for (const id of BOXES) {
      expect((run.field(FORM, id) as { unsupported?: boolean }).unsupported).toBe(true);
    }
    expect(run.value(FORM, NAME)).toBe("Vilnar Thornquist");
  });
});

describe("no answers, nothing changes", () => {
  it("every Form 1040 value is the same with and without the two answers", () => {
    const withAnswers = evaluate();
    const without = evaluate(factsWith(NO_REQUEST));
    const values = (run: ReturnType<typeof evaluate>) =>
      run.form("form-1040").fields.map((field) => [field.fieldId, JSON.stringify(field.result)]);
    expect(values(without)).toEqual(values(withAnswers));
  });
});
