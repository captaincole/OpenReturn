/*
 * Lines 10 and 26 add lines that can wait for an answer. A line that waits is
 * blank, and a sum would read it as 0, so the total waits with it
 * (sumWhenAllKnown). The synthetic odessa scenario, without its savings bonds,
 * is the base.
 */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  EDUCATOR_EXPENSE_KEYS,
  isSavingsBondCashedFactKey,
  OTHER_INCOME_KEYS,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { odessaScenario as base } from "../../../scenarios/synthetic/odessa/index.js";

const template = base.facts.find((fact) => isSavingsBondCashedFactKey(fact.key)) as TaxFactRow;
const noBonds = base.facts.filter((fact) => !isSavingsBondCashedFactKey(fact.key));

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-1-totals-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, missing: result.forms.get("schedule-1")?.missingInputs ?? [] };
}

const educator = factRow("other", EDUCATOR_EXPENSE_KEYS.taxpayer, 250);
const juryDuty = factRow("other", OTHER_INCOME_KEYS.juryDutyPay, 400);

describe("line 26 waits while a Part II line waits", () => {
  it("educator expenses and the $45 early withdrawal penalty: line 26 is $295", () => {
    expect(evaluate([...noBonds, educator]).value("schedule-1", "1.line.26")).toBe(295);
  });

  it("alimony paid with no agreement date: line 19a waits, and line 26 and Form 1040 line 10 with it", () => {
    const alimony = factRow("other", ADJUSTMENT_KEYS.alimonyPaid, 12000);
    const run = evaluate([...noBonds, educator, alimony]);
    expect(run.missing).toContain(ADJUSTMENT_KEYS.alimonyPaidAgreementDate);
    expect(run.value("schedule-1", "1.line.19a")).toBeUndefined();
    expect(run.value("schedule-1", "1.line.26")).toBeUndefined();
    expect(run.value("form-1040", "line.10")).toBeUndefined();
  });
});

describe("line 10 waits while line 2a waits", () => {
  it("jury duty pay alone: line 10 is $400", () => {
    expect(evaluate([...noBonds, juryDuty]).value("schedule-1", "0.line.10")).toBe(400);
  });

  it("alimony received with no agreement date: line 2a waits, and line 10 with it", () => {
    const alimony = factRow("other", OTHER_INCOME_KEYS.alimonyReceived, 12000);
    const run = evaluate([...noBonds, juryDuty, alimony]);
    expect(run.missing).toContain(OTHER_INCOME_KEYS.alimonyReceivedAgreementDate);
    expect(run.value("schedule-1", "0.line.10")).toBeUndefined();
  });
});
