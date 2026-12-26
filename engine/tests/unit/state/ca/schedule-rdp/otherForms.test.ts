/*
 * The other California forms on an RDP filing (schedule-rdp/rdpFiling.ts,
 * withRdpPartnerGaps). The synthetic annoura scenario is the base: every
 * California form is made to file, and none prints a number from this
 * filing's amounts alone outside the lines Schedule RDP settles. A return
 * that is not an RDP filing computes as before.
 */

import { describe, expect, it } from "vitest";
import { lookupStandardDeduction } from "../../../../../src/data/standardDeduction.js";
import { CA_SEPARATE_RETURN_SPOUSE_KEYS } from "../../../../../src/facts/index.js";
import type { AIDecisionRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { CA_SPECS } from "../../../../../src/state/ca/index.js";
import {
  isRdpFiling,
  RDP_PARTNER_CALIFORNIA_AMOUNTS,
  withRdpPartnerGaps,
} from "../../../../../src/state/ca/schedule-rdp/rdpFiling.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { annouraScenario as annoura } from "../../../../scenarios/synthetic/annoura/index.js";
import { beslanScenario } from "../../../../scenarios/synthetic/beslan/index.js";
import { tcbCa001Scenario } from "../../../../scenarios/tcb-ca-001/index.js";
import { tcbCa007Scenario } from "../../../../scenarios/tcb-ca-007/index.js";
import type { Scenario } from "../../../../types.js";

const evaluate = (scenario: Scenario, decisions: AIDecisionRow[] = scenario.decisions) =>
  evaluateScenario({
    filing: { id: `rdp-other-forms-${scenario.name}`, taxYear: scenario.taxYear },
    facts: scenario.facts,
    decisions,
    authEmail: null,
  });

type Evaluated = ReturnType<typeof evaluate>;

const files = (result: Evaluated, formId: string) => {
  const form = result.forms.get(formId);
  return form?.mustFile.ok === true && form.mustFile.value === true;
};

/* The other California returns file instead of Form 540: they are not forced. */
const NOT_FORCED = new Set(["form-540nr", "form-540-2ez"]);

/* Annoura's decisions with every other California form's must-file decision set to true. */
function everyCaliforniaForm(): { result: Evaluated; forced: string[] } {
  const info = evaluate(annoura).filingInfo;
  const forced = CA_SPECS.map((spec) => spec.formId).filter((formId) => !NOT_FORCED.has(formId));
  const keys = forced.flatMap((formId) => info.mustFile?.[formId]?.decisionKey ?? []);
  const decisions = annoura.decisions
    .filter((row) => !keys.includes(row.decisionKey))
    .concat(
      keys.map((key) =>
        decisionRow({
          userId: annoura.userId,
          taxYear: annoura.taxYear,
          key,
          decision: true,
          rationale: "test",
        }),
      ),
    );
  return { result: evaluate(annoura, decisions), forced };
}

/* The part of a field id after the form id: "form-540.line.13_federal_agi" → "line.13_federal_agi". */
const keyOf = (formId: string, fieldId: string) => fieldId.slice(formId.length + 1);

/* Every form's header and signing fields name the people on the return. */
const isIdentity = (key: string) =>
  key
    .split(".")
    .slice(0, 2)
    .some((part) => part === "header" || part === "signing");

/* Form 540 on an RDP filing (540/rdpFiling.ts): the exemptions, line 13 and line 32. */
const FORM_540_LINES = new Set([
  "line.7_personal_exemption_count",
  "line.7_personal_exemption_amount",
  "line.8_blind_exemption_count",
  "line.8_blind_exemption_amount",
  "line.9_senior_exemption_count",
  "line.9_senior_exemption_amount",
  "line.10_dependent_exemption_count",
  "line.10_dependent_exemption_amount",
  "line.11_total_exemption_amount",
  "line.13_federal_agi",
  "line.32_exemption_credits",
]);

/* The numbers an RDP filing may print: Schedule RDP, Form 540's lines above, Schedule CA column A. */
function mayPrint(formId: string, key: string): boolean {
  if (formId === "schedule-rdp" || isIdentity(key)) return true;
  if (formId === "form-540") return FORM_540_LINES.has(key) || key.startsWith("page2.");
  if (formId === "schedule-ca") return key.endsWith("_federal");
  return false;
}

describe("the other California forms on an RDP filing", () => {
  const { result, forced } = everyCaliforniaForm();
  const filed = forced.filter((formId) => files(result, formId));

  it("is an RDP filing on which nearly every California form files", () => {
    expect(isRdpFiling(result.filingInfo)).toBe(true);
    expect(files(result, "form-540")).toBe(true);
    expect(filed.length).toBeGreaterThan(50);
  });

  it("prints no number outside Schedule RDP, Form 540's settled lines and Schedule CA column A", () => {
    const printed = filed.flatMap((formId) =>
      (result.forms.get(formId)?.fields ?? [])
        .filter((field) => field.result.ok && typeof field.result.value === "number")
        .map((field) => ({ formId, key: keyOf(formId, field.fieldId) }))
        .filter(({ formId, key }) => !mayPrint(formId, key))
        .map(({ formId, key }) => `${formId}.${key}`),
    );
    expect(printed).toEqual([]);
  });

  it("names the partner's amounts on the lines of a form like FTB 3514", () => {
    const fields = result.forms.get("form-3514")?.fields ?? [];
    const reasons = new Set(
      fields.flatMap((field) =>
        !field.result.ok && "unsupported" in field.result ? [field.result.reason] : [],
      ),
    );
    expect(reasons).toEqual(new Set([RDP_PARTNER_CALIFORNIA_AMOUNTS]));
    const header = fields.find((field) => field.fieldId === "form-3514.0.header.ssn_or_itin");
    expect(header?.result).toMatchObject({ ok: true, value: "400000731" });
  });

  it("shows both RDP partners on headers that use namesOnCaliforniaReturn", () => {
    const expectedName = "Annoura Selwyn & Alliandre Tremaine";
    const checks: Array<[string, string]> = [
      ["form-3540", "0.header.name_on_return"],
      ["form-3521", "0.header.name_on_return"],
      ["form-3807", "0.header.name_on_return"],
      ["form-3809", "0.header.name_shown_on_return"],
      ["form-3820", "0.header.name_on_return"],
      ["form-3831", "0.header.name_on_return"],
      ["schedule-g-1", "0.header.name"],
      ["schedule-r-ca", "0.header.name"],
    ];
    for (const [formId, fieldKey] of checks) {
      const found = result.forms
        .get(formId)
        ?.fields.find((field) => field.fieldId === `${formId}.${fieldKey}`)?.result;
      expect(found, `${formId}.${fieldKey}`).toMatchObject({ ok: true, value: expectedName });
    }
  });

  it("shows the couple's California side of the deductions comparison", () => {
    // Annoura's Schedule A holds only California income tax and SDI, which California takes out.
    const comparison = evaluate(annoura).deductions.comparison;
    expect(comparison?.ca).toMatchObject({ itemized: 0, standard: 11412 });
  });
});

describe("withRdpPartnerGaps", () => {
  const bindings = { "0.header.name": () => "A", "0.line.1": () => 5, "signing.date": () => "x" };
  const run = (info: object) =>
    Object.entries(withRdpPartnerGaps("form-test", bindings)).map(([key, bind]) => [
      key,
      (bind as (form: never, info: never) => unknown)(undefined as never, info as never),
    ]);

  it("keeps every binding on a return whose two filing statuses match", () => {
    expect(run({ filingStatus: "single", californiaFilingStatus: "single" })).toEqual([
      ["0.header.name", "A"],
      ["0.line.1", 5],
      ["signing.date", "x"],
    ]);
  });

  it("keeps the header and signing fields on an RDP filing and names the gap on the others", () => {
    expect(
      run({ filingStatus: "single", californiaFilingStatus: "married_filing_jointly" }),
    ).toEqual([
      ["0.header.name", "A"],
      ["0.line.1", { ok: false, unsupported: true, reason: RDP_PARTNER_CALIFORNIA_AMOUNTS }],
      ["signing.date", "x"],
    ]);
  });
});

/* Three wrapped forms on returns that are not RDP filings: each locked value as before. */
describe.each([
  { scenario: tcbCa001Scenario, formId: "form-3514" },
  { scenario: tcbCa007Scenario, formId: "form-3885a" },
  { scenario: beslanScenario, formId: "schedule-d-ca" },
])("$formId on $scenario.name, not an RDP filing", ({ scenario, formId }) => {
  const result = evaluate(scenario);
  const fields = result.forms.get(formId)?.fields ?? [];
  const expected = scenario.forms.find((form) => form.formId === formId)!.expected.engineFields;

  it("files and computes its locked values", () => {
    expect(isRdpFiling(result.filingInfo)).toBe(false);
    expect(files(result, formId)).toBe(true);
    expect(Object.keys(expected).length).toBeGreaterThan(0);
    const values = Object.fromEntries(
      Object.keys(expected).map((fieldId) => {
        const found = fields.find((field) => field.fieldId === fieldId)?.result;
        return [fieldId, found?.ok ? found.value : found];
      }),
    );
    expect(values).toEqual(expected);
  });

  it("names no RDP gap", () => {
    const reasons = fields.flatMap((field) =>
      !field.result.ok && "unsupported" in field.result ? [field.result.reason] : [],
    );
    expect(reasons).not.toContain(RDP_PARTNER_CALIFORNIA_AMOUNTS);
  });
});

describe("the deductions comparison on a California return that is not an RDP filing", () => {
  it("takes California's standard deduction for the California filing status", () => {
    /* Her spouse itemizes, which leaves no standard deduction: here the spouse does not. */
    const { spouseItemizes } = CA_SEPARATE_RETURN_SPOUSE_KEYS;
    const facts = tcbCa007Scenario.facts.filter(({ key }) => key !== spouseItemizes);
    const result = evaluate({ ...tcbCa007Scenario, facts });
    const status = result.filingInfo.californiaFilingStatus!;
    const ca = result.deductions.comparison?.ca;
    expect(ca?.standard).toBe(lookupStandardDeduction("state-ca", 2025, status));
    expect(status).toBe(result.filingInfo.filingStatus);
  });
});
