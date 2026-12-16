/*
 * Form 7220 on a whole return: who files, one copy for each facility, the
 * header, a facility that waits, and the line 10 statement. The synthetic aram
 * return (a Texas furniture shop) is the base; the facility facts are added.
 */

import { describe, expect, it } from "vitest";
import {
  attachmentFactKey,
  makePwaFacilityFactKey,
  type PwaFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form7220Bindings } from "../../../../src/federal/7220/bindings.js";
import catalogJson from "../../../../src/federal/7220/catalog.json";
import type { Form7220FilingInfo } from "../../../../src/federal/7220/filingInfo.js";
import { NO_ALTERATIONS_STATEMENT } from "../../../../src/federal/7220/requiredAttachments.js";
import { resolve7220Info } from "../../../../src/federal/7220/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { aramScenario as aram } from "../../../scenarios/synthetic/aram/index.js";
import { FACILITY } from "./fixtures.js";

const SOLAR_KEY = makePwaFacilityFactKey("test-solar");
const STORAGE_KEY = makePwaFacilityFactKey("test-storage");
const STATEMENT_KEY = attachmentFactKey(NO_ALTERATIONS_STATEMENT, "test-solar");

const base = aram.facts[0]!;
const row = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...base,
  id: `f-${key}`,
  category,
  key,
  value,
});
const solar = (value: Partial<PwaFacilityFactValue> = {}) =>
  row(SOLAR_KEY, { ...FACILITY, ...value });
const storage = row(STORAGE_KEY, {
  ...FACILITY,
  claimedOn: "3468_part_v",
  description: "Battery storage",
  alterationsOrRepairs: true,
});
const statement = row(STATEMENT_KEY, { documentId: "doc-7220-statement" });

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = aram.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7220-test", taxYear: 2025 },
    facts: [...aram.facts, ...extra],
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-7220");
  const value = (id: string) => {
    const found = form?.fields.find((each) => each.fieldId === `form-7220.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    value,
    missing: form?.missingInputs ?? [],
    pending: pendingInputs(result).pendingFacts,
    attachments: result.attachments,
  };
}

const infoOf = (extra: TaxFactRow[]): Form7220FilingInfo =>
  resolve7220Info(
    makeResolverInputs({ facts: [...aram.facts, ...extra], decisions: aram.decisions }),
  );

describe("Form 7220 bindings", () => {
  it("give every catalog field one rule", () => {
    const bound = Object.keys(form7220Bindings()).sort();
    const fields = catalogJson.fields.map((each) => each.fieldId.slice("form-7220.".length));
    expect(bound).toEqual(fields.sort());
  });
});

describe("Form 7220 on a return", () => {
  it("files for a facility fact, and not without one", () => {
    expect(evaluate([solar(), statement]).files).toBe(true);
    expect(evaluate([]).files).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = [
      ...aram.decisions,
      decisionRow({
        userId: base.userId,
        taxYear: 2025,
        key: "decisions.scope.must_file_7220",
        decision: false,
        rationale: "test",
      }),
    ];
    expect(evaluate([solar(), statement], decisions).files).toBe(false);
  });

  it("prints the header, Part I and the totals of the facility", () => {
    const run = evaluate([solar(), statement]);
    expect(run.value("0.header.taxpayer_name")).toBe("Aram Pellingham");
    expect(run.value("0.header.identifying_number")).toBe("400003468");
    expect(run.value("0.part1.6_form_3468_part_vi")).toBe(true);
    expect(run.value("1.part2.line20_col_h")).toBe(12_002);
    expect(run.value("2.part3.line18_col_i")).toBe(625);
    expect(run.value("3.part4.line18_col_f")).toBe(10_000);
    expect(run.missing).toEqual([]);
  });

  it("prints one copy for each facility, in the order recorded", () => {
    const info = infoOf([solar(), storage, statement]);
    expect(info.form7220Copies?.map((copy) => copy.key)).toEqual([SOLAR_KEY, STORAGE_KEY]);
    const names = { taxpayerFirstName: "Aram", taxpayerLastName: "Pellingham" };
    const second = { ...info, ...names, form7220CopyIndex: 1 };
    const rules = form7220Bindings();
    expect(rules["0.part1.2a_facility_description"]!(undefined, second)).toBe("Battery storage");
    expect(rules["0.part1.6_form_3468_part_v"]!(undefined, second)).toBe(true);
    expect(rules["0.part1.6_form_3468_part_vi"]!(undefined, second)).toBeUndefined();
    expect(rules["0.header.taxpayer_name"]!(undefined, second)).toBe("Aram Pellingham");
  });

  it("a facility with a missing answer is listed, and its line is blank", () => {
    const run = evaluate([solar({ projectLaborAgreement: undefined }), statement]);
    expect(run.missing).toEqual([SOLAR_KEY]);
    expect(run.pending).toContain(SOLAR_KEY);
    expect(run.value("0.part1.7_qualifying_pla_no")).toBeUndefined();
    expect(run.value("0.part1.7_qualifying_pla_yes")).toBeUndefined();
  });
});

describe("Form 7220 line 10 statement", () => {
  it("line 10 No waits for the signed statement of that facility", () => {
    const run = evaluate([solar()]);
    expect(run.missing).toEqual([STATEMENT_KEY]);
    expect(run.pending).toContain(STATEMENT_KEY);
    expect(run.attachments).toEqual([
      expect.objectContaining({
        key: STATEMENT_KEY,
        about: "Ground-mounted solar array",
        documentId: undefined,
      }),
    ]);
  });

  it("the statement's fact names the document", () => {
    const run = evaluate([solar(), statement]);
    expect(run.missing).toEqual([]);
    expect(run.attachments.map((each) => each.documentId)).toEqual(["doc-7220-statement"]);
  });

  it("line 10 Yes needs no statement", () => {
    const run = evaluate([solar({ alterationsOrRepairs: true })]);
    expect(run.attachments).toEqual([]);
    expect(run.missing).toEqual([]);
  });
});
