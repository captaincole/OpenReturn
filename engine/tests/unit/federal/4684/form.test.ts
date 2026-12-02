/*
 * Form 4684 Sections B, C and D on a whole return: who files, what each copy
 * prints, where the results go (Form 4797, Schedule 1 line 4 with its "4684"
 * box, Schedule A line 16, Schedule D lines 4 and 11), the gaps, and that a
 * return with no Section B, C or D fact is unchanged. anaiya is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isBusinessCasualtyEventFactKey,
  isBusinessPropertySaleFactKey,
  isPonziTheftFactKey,
  makeBusinessCasualtyEventFactKey,
  makeCasualtyEventFactKey,
  type BusinessCasualtyEventFactValue,
  type CasualtyEventFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { HOME_GAP } from "../../../../src/federal/4684/sectionB.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { anaiyaScenario as base } from "../../../scenarios/synthetic/anaiya/index.js";

beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-4684-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, value, files, pending: pendingInputs(result).pendingFacts };
}

const FIRE_KEY = makeBusinessCasualtyEventFactKey("warehouse-fire");
const BURGLARY_KEY = makeCasualtyEventFactKey("burglary");
const fireFact = base.facts.find((fact) => fact.key === FIRE_KEY)!;
const fire = fireFact.value as BusinessCasualtyEventFactValue;
const withFire = (event: BusinessCasualtyEventFactValue): TaxFactRow => ({
  ...fireFact,
  value: event,
});

/* No Ponzi loss and no sale: the fire's short-term losses only, so Form 4797 is not required. */
const shortTermOnly = [
  ...base.facts.filter(
    (fact) =>
      !isPonziTheftFactKey(fact.key) &&
      !isBusinessPropertySaleFactKey(fact.key) &&
      fact.key !== FIRE_KEY,
  ),
  withFire({ ...fire, properties: fire.properties.filter((each) => !each.heldMoreThanOneYear) }),
];

describe("Schedule 1 line 4 when Form 4797 is not otherwise required", () => {
  const run = evaluate(shortTermOnly);

  it("takes line 31 with the 4684 box, and Form 4797 does not file", () => {
    expect(run.files("form-4797")).toBe(false);
    expect(run.value("form-4684", "1.line.31_net_short_term_gain_or_loss")).toBe(-6000);
    expect(run.value("schedule-1", "0.line.4")).toBe(-6000);
    expect(run.value("schedule-1", "0.line.4_form_4684")).toBe(true);
    expect(run.value("schedule-1", "0.line.4_form_4797")).toBeUndefined();
    expect(run.value("schedule-1", "0.line.10")).toBe(-6000);
    expect(run.value("form-1040", "line.8")).toBe(-6000);
  });

  it("puts line 32 on Schedule A line 16 alone", () => {
    expect(run.value("schedule-a", "0.line.16_other_itemized_deductions_description")).toBe(
      "Form 4684, lines 32 and 38b 6,500",
    );
  });
});

describe("gaps and waits", () => {
  it("a home used for business holds lines 27, 28 and Part II, and what they send", () => {
    const home = withFire({
      ...fire,
      properties: fire.properties.map((each, index) =>
        index === 0 ? { ...each, homeUsedForBusinessOrRented: true } : each,
      ),
    });
    const run = evaluate([...base.facts.filter((fact) => fact.key !== FIRE_KEY), home]);
    expect(run.field("form-4684", "1.line.31_net_short_term_gain_or_loss")).toMatchObject({
      unsupported: true,
      reason: HOME_GAP,
    });
    expect(run.field("form-4797", "0.line.14_net_gain_loss_form_4684")).toMatchObject({
      unsupported: true,
    });
    expect(run.field("schedule-a", "0.line.16_other_itemized_deductions_amount")).toMatchObject({
      unsupported: true,
    });
  });

  it("a gain with no amount received waits, and asks for the fire", () => {
    const waiting = withFire({
      ...fire,
      properties: fire.properties.map((each) => ({ ...each, reimbursementReceived: undefined })),
    });
    const run = evaluate([
      ...shortTermOnly.filter((fact) => fact.key !== FIRE_KEY),
      waiting,
      ...base.facts.filter((fact) => isPonziTheftFactKey(fact.key)),
    ]);
    expect(run.pending).toContain(FIRE_KEY);
    expect(run.value("form-4684", "1.line.39_net_long_term_gain")).toBeUndefined();
  });

  /*
   * Jewelry in place of the handbag: its $5,000 long-term gain is a collectibles
   * gain for line 3 of the 28% Rate Gain Worksheet
   * (irs-1040sd-inst-2025::sec::line-18::b02), so Schedule D line 18 has it.
   */
  it("a collectible's long-term gain goes on the 28% Rate Gain Worksheet", () => {
    const burglary = base.facts.find((fact) => fact.key === BURGLARY_KEY)!;
    const event = burglary.value as CasualtyEventFactValue;
    const jewelry = {
      ...burglary,
      value: {
        ...event,
        properties: event.properties.map((each, index) =>
          index === 0 ? { ...each, type: "Jewelry", collectible: true } : each,
        ),
      },
    };
    const run = evaluate([...base.facts.filter((fact) => fact.key !== BURGLARY_KEY), jewelry]);
    const before = evaluate(base.facts);
    expect(run.value("schedule-d", "0.line.4_short_term_gain_other_forms")).toBe(600);
    expect(run.value("schedule-d", "0.line.11_long_term_gain_other_forms")).toBe(400);
    expect(run.value("schedule-d", "1.line.18_rate_gain_worksheet_amount")).toBe(5000);
    // The $400 net long-term gain moves from 15% to 24%: $36 more tax.
    expect(before.value("form-1040", "line.16")).toBe(26519);
    expect(run.value("form-1040", "line.16")).toBe(26555);
  });

  it("a long-term gain with no collectible answer waits, and asks for the burglary", () => {
    const burglary = base.facts.find((fact) => fact.key === BURGLARY_KEY)!;
    const event = burglary.value as CasualtyEventFactValue;
    const unanswered = {
      ...burglary,
      value: {
        ...event,
        properties: event.properties.map((each) => ({ ...each, collectible: undefined })),
      },
    };
    const run = evaluate([...base.facts.filter((fact) => fact.key !== BURGLARY_KEY), unanswered]);
    expect(run.pending).toContain(BURGLARY_KEY);
    expect(run.value("schedule-d", "0.line.11_long_term_gain_other_forms")).toBeUndefined();
  });
});

/*
 * irs-4684-face-2025::sec::face-part-ii::b02: line 38b goes on Schedule A line
 * 16, which counts only on a return that itemizes.
 */
describe("the itemize-or-standard choice", () => {
  it("is asked while Section B sends Schedule A an amount and the choice is not made", () => {
    const decisions = base.decisions.filter(
      (row) => row.decisionKey !== "decisions.itemize_vs_standard",
    );
    const result = evaluateScenario({
      filing: { id: "form-4684-itemize", taxYear: base.taxYear },
      facts: base.facts,
      decisions,
      authEmail: null,
    });
    expect(pendingInputs(result).pendingDecisions).toContain("decisions.itemize_vs_standard");
    const answered = evaluateScenario({
      filing: { id: "form-4684-itemize", taxYear: base.taxYear },
      facts: base.facts,
      decisions: base.decisions,
      authEmail: null,
    });
    expect(pendingInputs(answered).pendingDecisions).not.toContain("decisions.itemize_vs_standard");
  });
});

describe("no Section B, C or D fact", () => {
  it("files no Part II, no Section C or D, and no Form 4797 line 3 or 14", () => {
    const facts = base.facts.filter(
      (fact) => !isBusinessCasualtyEventFactKey(fact.key) && !isPonziTheftFactKey(fact.key),
    );
    const run = evaluate(facts);
    expect(run.value("form-4684", "1.line.28_casualty_or_theft_loss")).toBeUndefined();
    expect(run.value("form-4684", "2.line.51_deductible_theft_loss")).toBeUndefined();
    expect(run.value("form-4797", "0.line.3_gain_form_4684")).toBeUndefined();
    expect(run.value("form-4797", "0.line.7_net_section_1231_gain_loss")).toBe(-20000);
    expect(run.value("schedule-d", "0.line.4_short_term_gain_other_forms")).toBe(600);
  });
});

describe("copies", () => {
  const spec = getFormSpec("form-4684");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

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

  it("prints three copies: Section C's Part I first, the fire's on copy 1", () => {
    const forms = copies(base.facts);
    expect(forms).toHaveLength(3);
    expect(forms.map((form) => form.get("form-4684.1.line.28_casualty_or_theft_loss"))).toEqual([
      56750,
      18500,
      undefined,
    ]);
    const fire1 = forms[1]!;
    expect(fire1.get("form-4684.1.line.19_property_a_description")).toBe(
      "Forklift, Tampa FL, acquired 01/15/2025",
    );
    expect(fire1.get("form-4684.1.line.26_smaller_of_line_20_or_25_col_b")).toBe(7500);
    expect(fire1.get("form-4684.1.line.22_gain_from_casualty_or_theft_col_c")).toBe(72000);
    expect(fire1.get("form-4684.1.line.27_loss_less_reimbursement_col_d")).toBe(6000);
  });

  it("prints Part II, Section C and Section D on copy 0 only", () => {
    const forms = copies(base.facts);
    expect(forms[1]!.get("form-4684.1.line.39_net_long_term_gain")).toBeUndefined();
    expect(forms[1]!.get("form-4684.2.line.51_deductible_theft_loss")).toBeUndefined();
    expect(forms[1]!.get("form-4684.3.line.52_disaster_name_description")).toBeUndefined();
    expect(forms[2]!.get("form-4684.0.line.12_loss_after_floor")).toBe(1700);
  });
});
