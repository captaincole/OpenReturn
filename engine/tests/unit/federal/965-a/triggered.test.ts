/*
 * Law audit 1040-F43: a 2025 triggering event under section 965(i) adds the
 * triggered deferred net 965 tax liability to Form 1040 line 16 with box 3
 * "965INC" (irs-1040-inst-2025::sec::single-1::b02; usc-26-2025::sec::s965::i-1),
 * and with an installment election Schedule 3 line 13d takes the part left
 * after year 1 (irs-1040-inst-2025::sec::line-13d::b01). Form 3800 line 7
 * leaves it out (irs-3800-inst-2025::sec::line-7::b01). The synthetic ferane
 * scenario is the base: line 16 is $34,187 there.
 */

import { describe, expect, it } from "vitest";
import {
  makeSection965DeferredFactKey,
  makeSection965OtherLiabilityFactKey,
  type Section965OtherLiabilityValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { line7Of, type Form3800Info } from "../../../../src/federal/3800/tax.js";
import { PART_IV_DIFFERS } from "../../../../src/federal/965-a/triggered.js";
import { evaluateScenario } from "../../../../src/index.js";
import { feraneScenario as ferane } from "../../../scenarios/synthetic/ferane/index.js";

const TRIGGERED = makeSection965OtherLiabilityFactKey("tillicum-triggered");
const BASE_LINE_16 = 34187;

const row = (key: string, value: unknown): TaxFactRow => ({
  ...ferane.facts[0]!,
  id: `f-${key}`,
  category: "foreign",
  key,
  value,
});

/* The Part IV row the liability leaves: "reported in column (f) as a negative number" (part-iv-annual-report-of-deferred::b03). */
const partIV = (amount: number) =>
  row(makeSection965DeferredFactKey("tillicum-bay"), {
    electionOrTransferYear: 2018,
    name: "Tillicum Bay Exports Inc",
    ein: "00-0009653",
    beginningDeferred: amount,
    triggeredThisYear: amount,
  });

/* Ferane's Tillicum Bay line, triggered in 2025 instead of 2022. */
function triggeredIn2025(amount: number, installmentElection: boolean, withPartIV = true) {
  const facts = ferane.facts.map((fact) =>
    fact.key === TRIGGERED
      ? {
          ...fact,
          value: {
            ...(fact.value as Section965OtherLiabilityValue),
            year: 2025,
            triggeredLiability: amount,
            installmentElection,
            paidByInstallmentYear: {},
          },
        }
      : fact,
  );
  const result = evaluateScenario({
    filing: { id: "section-965i-test", taxYear: ferane.taxYear },
    facts: withPartIV ? [...facts, partIV(amount)] : facts,
    decisions: ferane.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { result, field, value };
}

describe("Form 1040 line 16: a section 965(i) triggering event (law audit 1040-F43)", () => {
  it('the finding\'s example: $10,000 triggered, no installment election: line 16 adds $10,000, box 3 "965INC 10,000"', () => {
    const run = triggeredIn2025(10000, false);
    expect(run.value("form-1040", "line.16")).toBe(BASE_LINE_16 + 10000);
    expect(run.value("form-1040", "line.16_from_other_form")).toBe(true);
    expect(run.value("form-1040", "line.16_other_form_number")).toBe("965INC 10,000");
    expect(run.value("form-1040", "line.24")).toBe(BASE_LINE_16 + 10000);
    // Paid in full: Part II column (b) holds it, and nothing is deferred.
    expect(run.value("form-965-a", "0.part2.6_liability_paid_col_b")).toBe(10000);
    expect(run.value("schedule-3", "0.line.13d")).toBeUndefined();
  });

  it("with an installment election, line 16 adds the whole $10,000 and line 13d takes the $9,200 left after year 1", () => {
    const run = triggeredIn2025(10000, true);
    expect(run.value("form-1040", "line.16")).toBe(BASE_LINE_16 + 10000);
    expect(run.value("form-965-a", "0.part2.6_liability_paid_col_b")).toBe(800);
    expect(run.value("schedule-3", "0.line.13d")).toBe(9200);
  });

  it("Form 965-A Parts I and IV that do not agree make line 16 a gap, not a silent amount", () => {
    const run = triggeredIn2025(10000, false, false);
    const line16 = run.field("form-1040", "line.16") as { unsupported?: boolean; reason?: string };
    expect(line16.unsupported).toBe(true);
    expect(line16.reason).toBe(PART_IV_DIFFERS);
  });

  it("Form 3800 line 7 leaves out the triggered liability", () => {
    const info = {
      filingStatus: "single",
      section965Triggered: { tax: 10000, deferred: 0 },
    } as unknown as Form3800Info;
    const form = { "form-1040.line.16": 30000 };
    expect(line7Of(form, info)).toBe(20000);
  });

  it("ferane's 2022 trigger is not a 2025 one: line 16 keeps no 965INC", () => {
    const result = evaluateScenario({
      filing: { id: "section-965i-none", taxYear: ferane.taxYear },
      facts: ferane.facts,
      decisions: ferane.decisions,
      authEmail: null,
    });
    const line16 = result.forms
      .get("form-1040")
      ?.fields.find((each) => each.fieldId === "form-1040.line.16");
    expect(line16?.result.ok ? line16.result.value : undefined).toBe(BASE_LINE_16);
  });
});
