/*
 * What Schedule 1 lines 8q and 8s send to other forms. Line 8q (a taxable ABLE
 * distribution) files Form 5329 Part II; a W-2 with box 12 code II asks the
 * line 8s answer; line 8s makes EIC Step 5 and Schedule 8812 line 18a turn on
 * a choice no fact records. Sources: irs-1040-inst-2025 and
 * irs-5329-inst-2025, the block named in each test.
 */

import { describe, expect, it } from "vitest";
import { makeW2FactKey, OTHER_INCOME_KEYS, type W2FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { EDUCATION_DISTRIBUTION_GAP } from "../../../../src/federal/5329/accounts.js";
import { earnedIncome } from "../../../../src/federal/schedule-8812/worksheetB.js";
import { eicIncomeLimit } from "../../../../src/federal/schedule-eic/limits.js";
import {
  eicOutcome,
  MEDICAID_WAIVER_CHOICE_GAP,
} from "../../../../src/federal/schedule-eic/outcome.js";
import { evaluateScenario } from "../../../../src/index.js";
import { narenwinDecisions } from "../../../scenarios/synthetic/narenwin/decisions.js";
import { narenwinFacts } from "../../../scenarios/synthetic/narenwin/facts.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: "narenwin-synthetic",
  taxYear: 2025,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-02T00:00:00Z",
});

function run(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-1-lines-8q-8s", taxYear: 2025 },
    facts,
    decisions: narenwinDecisions,
    authEmail: null,
  });
  const outcome = (formId: string, fieldId: string) =>
    result.forms.get(formId)?.fields.find((candidate) => candidate.fieldId === fieldId)?.result;
  return {
    value: (formId: string, fieldId: string) => {
      const found = outcome(formId, fieldId);
      return found?.ok ? found.value : undefined;
    },
    gap: (formId: string, fieldId: string) => {
      const found = outcome(formId, fieldId);
      return found !== undefined && !found.ok && found.unsupported === true
        ? found.reason
        : undefined;
    },
    files: (formId: string) => {
      const mustFile = result.forms.get(formId)?.mustFile;
      return mustFile?.ok ? mustFile.value : undefined;
    },
    missing: (formId: string) => result.forms.get(formId)?.missingInputs ?? [],
  };
}

describe("line 8q files Form 5329 (irs-5329-inst-2025::sec::who-must-file::b02)", () => {
  it('"You received taxable distributions from ... ABLE accounts": Part II files, as a gap', () => {
    const lines = run([
      ...narenwinFacts,
      row("other", OTHER_INCOME_KEYS.ableTaxableDistributions, 420),
    ]);
    expect(lines.value("schedule-1", "schedule-1.0.line.8q")).toBe(420);
    expect(lines.files("form-5329")).toBe(true);
    expect(lines.gap("form-5329", "form-5329.0.line.8_additional_tax_education_able")).toBe(
      EDUCATION_DISTRIBUTION_GAP,
    );
  });
  it("without line 8q, Form 5329 does not file for narenwin", () => {
    expect(run(narenwinFacts).files("form-5329")).not.toBe(true);
  });
});

/* Identity facts of narenwin, and one caregiver's W-2. */
const identity = narenwinFacts.filter((fact) => fact.category === "identity");
const caregiverW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Spokane Valley Home Supports",
  employerEin: "00-0007125",
  employee: { firstName: "Narenwin", lastName: "Halvessa", ssn: "400-00-7121" },
  box1: 30000,
  box2: 0,
  box3: 30000,
  box4: 1860,
  box5: 30000,
  box6: 435,
  box12: [{ code: "II", amount: 30000 }],
} as W2FactValue;
const w2Row = row("wages", makeW2FactKey("valley-home-supports"), caregiverW2);

describe("a W-2 with box 12 code II (irs-1040-inst-2025::sec::line-8s::b01)", () => {
  it("asks the part of box 1 that is nontaxable; lines 8s, 9 and 10 wait", () => {
    const lines = run([...identity, w2Row]);
    expect(lines.files("schedule-1")).toBe(true);
    expect(lines.missing("schedule-1")).toContain(OTHER_INCOME_KEYS.medicaidWaiverInW2Box1);
    for (const line of ["8s", "9", "10"]) {
      expect(lines.value("schedule-1", `schedule-1.0.line.${line}`)).toBeUndefined();
    }
  });
  it("box 1 holds all $30,000: line 8s (30,000), line 10 −30,000, total income $0", () => {
    const lines = run([
      ...identity,
      w2Row,
      row("other", OTHER_INCOME_KEYS.medicaidWaiverInW2Box1, 30000),
    ]);
    expect(lines.missing("schedule-1")).not.toContain(OTHER_INCOME_KEYS.medicaidWaiverInW2Box1);
    expect(lines.value("schedule-1", "schedule-1.0.line.8s")).toBe(30000);
    expect(lines.value("schedule-1", "schedule-1.0.line.10")).toBe(-30000);
    expect(lines.value("form-1040", "form-1040.line.1a")).toBe(30000);
    expect(lines.value("form-1040", "form-1040.line.9")).toBe(0);
  });
  it("box 1 holds none of it (a stated 0): line 8s is blank and Schedule 1 does not file", () => {
    const lines = run([
      ...identity,
      w2Row,
      row("other", OTHER_INCOME_KEYS.medicaidWaiverInW2Box1, 0),
    ]);
    expect(lines.value("schedule-1", "schedule-1.0.line.8s")).toBeUndefined();
    expect(lines.files("schedule-1")).toBe(false);
  });
});

/* Step 5 with W-2 wages only: no Schedule SE, no business. */
const EIC_INFO = {
  mustFile: { "schedule-se": { ok: true, value: false } },
  filingStatus: "single",
  taxpayerSSN: "400-00-7121",
  taxpayerDateOfBirth: "07/14/1991",
  earnedIncomeCredit: {
    qualifyingChildren: 1,
    childrenWithSsn: 1,
    childrenOpen: false,
    nonresidentAlien: false,
    qualifyingChildOfAnother: false,
    mainHomeInUs: true,
    claimableAsDependent: false,
    deniedInEarlierYear: false,
    barredByIrs: false,
    selfEmployed: false,
    statutoryEmployee: false,
    openDependentKeys: [],
  },
} as unknown as Parameters<typeof eicOutcome>[1];

describe("EIC Step 5 line 2 (irs-1040-inst-2025::sec::step-5::b01)", () => {
  it('"unless you choose to include these amounts": line 8s with no recorded choice is a gap', () => {
    // W-2 box 1 $52,000, of which $26,000 is waiver pay: AGI $26,000.
    const form = {
      "form-1040.line.1z": 52000,
      "form-1040.line.11b": 26000,
      "schedule-1.0.line.8s": 26000,
    };
    expect(eicOutcome(form, EIC_INFO)).toEqual({
      kind: "unsupported",
      reason: MEDICAID_WAIVER_CHOICE_GAP,
    });
  });
  it("no credit when even line 1z less line 8s reaches the income limit", () => {
    const limit = eicIncomeLimit(1, false);
    const form = {
      "form-1040.line.1z": limit + 20000,
      "form-1040.line.11b": limit,
      "schedule-1.0.line.8s": 20000,
    };
    expect(eicOutcome(form, EIC_INFO).kind).toBe("none");
  });
  it("without line 8s, nothing changes: line 1z is earned income", () => {
    const form = { "form-1040.line.1z": 26000, "form-1040.line.11b": 26000 };
    expect(eicOutcome(form, EIC_INFO).kind).toBe("credit");
  });
});

describe("Schedule 8812 line 18a (irs-1040s8-inst-2025::sec::earned-income-chart-line-18a::b01)", () => {
  it("Step 5's earned income: line 8s with no recorded choice is a gap", () => {
    const form = { "form-1040.line.1z": 52000, "schedule-1.0.line.8s": 26000 };
    expect(earnedIncome(form, {} as Parameters<typeof earnedIncome>[1])).toEqual({
      ok: false,
      unsupported: true,
      reason: MEDICAID_WAIVER_CHOICE_GAP,
    });
  });
  it("without line 8s, line 1z", () => {
    const form = { "form-1040.line.1z": 52000 };
    expect(earnedIncome(form, {} as Parameters<typeof earnedIncome>[1])).toBe(52000);
  });
});
