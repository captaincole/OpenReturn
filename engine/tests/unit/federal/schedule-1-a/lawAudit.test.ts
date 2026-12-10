/*
 * Law audit findings on Schedule 1-A. The synthetic luan scenario is the base:
 * a joint return whose spouse, born in 1959, takes the Part V deduction. With
 * the spouse's W-2 at $120,000, MAGI is $221,205 and line 35 is $1,728.
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  FILER_ITIN_KEYS,
  FILER_SSN_NOT_VALID_KEYS,
  makeW2FactKey,
  SPOUSE_KEYS,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { luanScenario as base } from "../../../scenarios/synthetic/luan/index.js";

const FORM = "schedule-1-a";
const LINE_36B = "1.line.36b_senior_deduction_spouse";
const template = base.facts[0]!;

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* Mireille's W-2 at $120,000. */
const lowerWages = base.facts.map((fact) =>
  fact.key === makeW2FactKey("sierra-basin")
    ? { ...fact, value: { ...(fact.value as W2FactValue), box1: 120000, box5: 120000 } }
    : fact,
);

/* The facts with each given identity fact replaced or added. */
function withIdentity(changes: Record<string, unknown>): TaxFactRow[] {
  const kept = lowerWages.filter((fact) => !(fact.key in changes));
  return [
    ...kept,
    ...Object.entries(changes).map(([key, value]) => factRow("identity", key, value)),
  ];
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-1-a-law-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value, missing: form?.missingInputs ?? [] };
}

describe("schedule-1-a-F1: lines 2b and 2c without Form 2555", () => {
  it("are blank, not gaps", () => {
    const run = evaluate(base.facts);
    for (const id of ["0.line.2b_form_2555_line_45", "0.line.2c_form_2555_line_50"]) {
      expect(run.field(id)).toMatchObject({ ok: false });
      expect(run.field(id)).not.toHaveProperty("unsupported", true);
    }
  });
  it("the base return's spouse takes $1,728", () => {
    expect(evaluate(lowerWages).value(LINE_36B)).toBe(1728);
  });
});

describe("schedule-1-a-F3: a spouse who died in 2025 before reaching age 65", () => {
  /*
   * "Your spouse was born on February 14, 1960, and died on February 13, 2025.
   * Your spouse is considered age 65 at the time of death and would qualify ...
   * However, if your spouse died on February 12, 2025, your spouse isn't
   * considered age 65 and wouldn't qualify" (irs-1040-inst-2025::sec::part-v::b02).
   */
  const died = (date: string) =>
    evaluate(withIdentity({ [SPOUSE_KEYS.dob]: "02/14/1960", [DATE_OF_DEATH_KEYS.spouse]: date }));

  it("died February 12, 2025: no deduction for the spouse", () => {
    expect(died("02/12/2025").value(LINE_36B)).toBeUndefined();
  });
  it("died February 13, 2025: the spouse was 65 and qualifies", () => {
    expect(died("02/13/2025").value(LINE_36B)).toBe(1728);
  });
});

describe("schedule-1-a-F4: Part V needs an SSN, not an ITIN", () => {
  const ITIN = "912-70-1234";

  it("a spouse with an ITIN takes no deduction", () => {
    const run = evaluate(withIdentity({ [SPOUSE_KEYS.ssn]: ITIN, [FILER_ITIN_KEYS.spouse]: true }));
    expect(run.value(LINE_36B)).toBeUndefined();
  });
  it("a number that starts with 9 asks whether it is an ITIN, and line 36b waits", () => {
    const run = evaluate(withIdentity({ [SPOUSE_KEYS.ssn]: ITIN }));
    expect(run.value(LINE_36B)).toBeUndefined();
    expect(run.missing).toContain(FILER_ITIN_KEYS.spouse);
  });
  it("a number that starts with 9 and is an SSN keeps the deduction", () => {
    const run = evaluate(
      withIdentity({ [SPOUSE_KEYS.ssn]: ITIN, [FILER_ITIN_KEYS.spouse]: false }),
    );
    expect(run.value(LINE_36B)).toBe(1728);
  });
});

/*
 * schedule-1-a-F4: "A valid SSN for purposes of the enhanced deduction for
 * seniors is one that is valid for employment and that is issued by the SSA
 * before the due date" (irs-1040-inst-2025::sec::part-v::b02), and the same for
 * tips (::qualified-tips::b15) and overtime (::part-iii::b12). Luan received
 * the tips; Mireille, the senior, received the overtime (facts-2).
 */
describe("schedule-1-a-F4: an SSN not valid for employment", () => {
  const TIPS = "0.line.13_qualified_tips_deduction";
  const OVERTIME = "0.line.21_qualified_overtime_deduction";
  const notValid = (person: "taxpayer" | "spouse") =>
    evaluate(withIdentity({ [FILER_SSN_NOT_VALID_KEYS[person]]: true }));

  it("with no answer, every SSN counts", () => {
    const run = evaluate(lowerWages);
    expect(run.value(TIPS)).toBe(25000);
    expect(run.value(OVERTIME)).toBe(12750);
    expect(run.value(LINE_36B)).toBe(1728);
  });
  it("the taxpayer's SSN not valid: no tips deduction; the spouse keeps hers", () => {
    const run = notValid("taxpayer");
    expect(run.value(TIPS)).toBeUndefined();
    expect(run.value(OVERTIME)).toBe(12750);
    expect(run.value(LINE_36B)).toBe(1728);
  });
  it("the spouse's SSN not valid: no overtime and no senior deduction for her", () => {
    const run = notValid("spouse");
    expect(run.value(TIPS)).toBe(25000);
    expect(run.value(OVERTIME)).toBeUndefined();
    expect(run.value(LINE_36B)).toBeUndefined();
    expect(run.missing).toEqual([]);
  });
  it("a stated ITIN takes no tips deduction either", () => {
    const run = evaluate(
      withIdentity({ "identity.ssn": "912-70-1234", [FILER_ITIN_KEYS.taxpayer]: true }),
    );
    expect(run.value(TIPS)).toBeUndefined();
  });
});
