/*
 * Schedule 1 lines 1, 7, 8j to 8v, 24b, 24c, 24g, 24k and 24z, and Form 1040
 * line 1a, on the narenwin return with one answer changed at a time. Sources:
 * irs-1040-inst-2025, the block named in each test.
 */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  makeGovernmentPaymentsFactKey,
  makeSocialSecurityFactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  OTHER_INCOME_KEYS,
  STATE_REFUND_KEYS,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { narenwinDecisions } from "../../../scenarios/synthetic/narenwin/decisions.js";
import { narenwinFacts } from "../../../scenarios/synthetic/narenwin/facts.js";

type Change = Record<string, unknown | null>;

/* The narenwin facts with values replaced (null removes the fact), plus new rows. */
function factsWith(change: Change, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = narenwinFacts
    .filter((fact) => change[fact.key] !== null)
    .map((fact) => (fact.key in change ? { ...fact, value: change[fact.key] } : fact));
  return [...kept, ...extra];
}

function run(facts: TaxFactRow[], status = "single") {
  const decisions = narenwinDecisions.map((decision) =>
    decision.decisionKey === "decisions.scope.filing_status"
      ? { ...decision, decision: status }
      : decision,
  );
  const result = evaluateScenario({
    filing: { id: "schedule-1-remaining-lines", taxYear: 2025 },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, fieldId: string) =>
    result.forms.get(formId)?.fields.find((candidate) => candidate.fieldId === fieldId)?.result;
  return {
    value: (fieldId: string) => {
      const formId = fieldId.startsWith("form-1040") ? "form-1040" : "schedule-1";
      const outcome = field(formId, fieldId);
      return outcome?.ok ? outcome.value : undefined;
    },
    gap: (fieldId: string) => {
      const outcome = field("schedule-1", fieldId);
      return outcome !== undefined && !outcome.ok && outcome.unsupported === true
        ? outcome.reason
        : undefined;
    },
    missing: result.forms.get("schedule-1")?.missingInputs ?? [],
    files: result.forms.get("schedule-1")?.mustFile,
  };
}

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

const W2_KEY = makeW2FactKey("evergreen-home-care");
const homeCareW2 = narenwinFacts.find((fact) => fact.key === W2_KEY)!.value as W2FactValue;
const withWages = (box1: number) => ({ [W2_KEY]: { ...homeCareW2, box1 } });

describe("the narenwin return", () => {
  const lines = run(narenwinFacts);
  it("prints each newly ruled line", () => {
    expect(lines.value("schedule-1.0.header.form_1099k_error_amount")).toBe(700);
    expect(lines.value("schedule-1.0.line.1")).toBe(550);
    expect(lines.value("schedule-1.0.line.7")).toBe(4200);
    expect(lines.value("schedule-1.0.line.7_repaid_checkbox")).toBe(true);
    expect(lines.value("schedule-1.0.line.7_amount_repaid")).toBe(600);
    expect(lines.value("schedule-1.1.line.24c")).toBe(15000);
    expect(lines.value("schedule-1.1.line.24k")).toBe(1900);
  });
  it("line 9 adds lines 8j to 8v and subtracts line 8s (::line-8s::b01, a negative number)", () => {
    expect(lines.value("schedule-1.0.line.9")).toBe(
      1375 + 3200 + 15000 + 2800 + 9500 + 1850 + 640 - 12600,
    );
  });
  it("asks nothing more: the code II part in box 1 is stated", () => {
    expect(lines.missing).toEqual([]);
  });
  it("Form 1040 line 1a leaves out the W-2 pension and inmate wages (::line-1a::b01, b02)", () => {
    expect(lines.value("form-1040.line.1a")).toBe(64000 + 9500 + 1850 - 9500 - 1850);
  });
  it('line 24z and its type are blank: "Leave line 24z blank" (::line-24z::b01)', () => {
    expect(lines.value("schedule-1.1.line.24z")).toBeUndefined();
    expect(lines.value("schedule-1.1.line.24z_type")).toBeUndefined();
    expect(lines.gap("schedule-1.1.line.24z")).toBeUndefined();
  });
  it("prints the name shown on the return, by the rule Schedule 2 uses (returnNames.ts)", () => {
    expect(lines.gap("schedule-1.0.header.name")).toBeUndefined();
    expect(lines.value("schedule-1.0.header.name")).toBe("Narenwin Halvessa");
  });
});

describe("the Form 1099-K entry space (::form-s-1099-k::b02, b03)", () => {
  const entry = (amount: number) =>
    run(factsWith({ [OTHER_INCOME_KEYS.form1099KAmountInError]: amount })).value(
      "schedule-1.0.header.form_1099k_error_amount",
    );
  it("Example—Incorrect Form 1099-K: $800", () => expect(entry(800)).toBe(800));
  it("Example—Personal item sold at a loss: the couch, $700", () => expect(entry(700)).toBe(700));
  it("Example—Multiple incorrect Form(s) 1099-K: $800 + $700 = $1,500", () =>
    expect(entry(800 + 700)).toBe(1500));
});

describe("line 1 from the 2024 answers (::additional-income::b01)", () => {
  it("is blank when the 2024 return did not deduct income taxes", () => {
    const lines = run(factsWith({ [STATE_REFUND_KEYS.deductedIncomeTaxes2024]: false }));
    expect(lines.value("schedule-1.0.line.1")).toBeUndefined();
    expect(lines.value("schedule-1.0.line.10")).toBe(26515 - 550);
  });
  it("is a gap for a Pub. 525 case, and line 10 with it", () => {
    const lines = run(factsWith({ [STATE_REFUND_KEYS.pub525Case]: true }));
    expect(lines.gap("schedule-1.0.line.1")).toContain("Pub. 525");
    expect(lines.gap("schedule-1.0.line.10")).toContain("Pub. 525");
  });
  it("waits for a missing 2024 answer, and line 10 waits", () => {
    const lines = run(factsWith({ [STATE_REFUND_KEYS.scheduleALine17_2024]: null }));
    expect(lines.missing).toContain(STATE_REFUND_KEYS.scheduleALine17_2024);
    expect(lines.value("schedule-1.0.line.1")).toBeUndefined();
    expect(lines.value("schedule-1.0.line.10")).toBeUndefined();
  });
  it("asks whether the 2024 return deducted income taxes first", () => {
    const lines = run(factsWith({ [STATE_REFUND_KEYS.deductedIncomeTaxes2024]: null }));
    expect(lines.missing).toContain(STATE_REFUND_KEYS.deductedIncomeTaxes2024);
    expect(lines.missing).not.toContain(STATE_REFUND_KEYS.scheduleALine5d2024);
  });
  it("is a gap for a refund for another year (box 3) or business income (box 8)", () => {
    const key = makeGovernmentPaymentsFactKey("oregon-dor", "refund-2024");
    const refund = { payerName: "Oregon Department of Revenue", box2: 2950 };
    expect(
      run(factsWith({ [key]: { ...refund, box3: "2023" } })).gap("schedule-1.0.line.1"),
    ).toContain("other than 2024");
    expect(
      run(factsWith({ [key]: { ...refund, box8: true } })).gap("schedule-1.0.line.1"),
    ).toContain("box 8");
  });
});

describe("line 7 with a repayment (::line-7::b01)", () => {
  it("is box 1 less the repayment, with the box checked", () => {
    const lines = run(factsWith({ [OTHER_INCOME_KEYS.unemploymentRepaid]: 4800 }));
    expect(lines.value("schedule-1.0.line.7")).toBe(0);
    expect(lines.value("schedule-1.0.line.7_repaid_checkbox")).toBe(true);
  });
  it("is a gap when the repayment is more than box 1 (an earlier year's, Pub. 525)", () => {
    const lines = run(factsWith({ [OTHER_INCOME_KEYS.unemploymentRepaid]: 5000 }));
    expect(lines.gap("schedule-1.0.line.7")).toContain("Pub. 525");
    expect(lines.gap("schedule-1.0.line.10")).toContain("Pub. 525");
    expect(lines.value("schedule-1.0.line.7_repaid_checkbox")).toBeUndefined();
  });
  it("without a repayment, the box and the entry space are blank", () => {
    const lines = run(factsWith({ [OTHER_INCOME_KEYS.unemploymentRepaid]: null }));
    expect(lines.value("schedule-1.0.line.7")).toBe(4800);
    expect(lines.value("schedule-1.0.line.7_repaid_checkbox")).toBeUndefined();
    expect(lines.value("schedule-1.0.line.7_amount_repaid")).toBeUndefined();
  });
});

describe("line 24b (::line-24b::b01)", () => {
  it("takes expenses up to the line 8l income", () => {
    const lines = run(factsWith({ [ADJUSTMENT_KEYS.personalPropertyRentalExpenses]: 3200 }));
    expect(lines.value("schedule-1.1.line.24b")).toBe(3200);
  });
  it("is a gap for a net loss (a passive activity loss), and lines 25 and 26 with it", () => {
    const lines = run(factsWith({ [ADJUSTMENT_KEYS.personalPropertyRentalExpenses]: 3201 }));
    expect(lines.gap("schedule-1.1.line.24b")).toContain("passive");
    expect(lines.gap("schedule-1.1.line.25")).toContain("passive");
    expect(lines.gap("schedule-1.1.line.26")).toContain("passive");
  });
});

describe("line 24c: nontaxable when AGI with the medals is not over the limit (::line-8m::b01)", () => {
  /* Total income without the home care wages is 90,515 − 64,000 = 26,515; the other adjustments are 5,050. */
  it("is line 8m when total income is at most $1,000,000", () => {
    const lines = run(factsWith(withWages(1_000_000 - 26515)));
    expect(lines.value("form-1040.line.9")).toBe(1_000_000);
    expect(lines.value("schedule-1.1.line.24c")).toBe(15000);
  });
  it("is line 8m when the other adjustments bring AGI to the limit", () => {
    const lines = run(factsWith(withWages(1_000_000 - 26515 + 5050)));
    expect(lines.value("schedule-1.1.line.24c")).toBe(15000);
  });
  it("is blank one dollar above the limit: the medals stay taxable on line 8m", () => {
    const lines = run(factsWith(withWages(1_000_000 - 26515 + 5051)));
    expect(lines.value("schedule-1.1.line.24c")).toBeUndefined();
    expect(lines.value("schedule-1.0.line.8m")).toBe(15000);
  });
  it("uses $500,000 for married filing separately", () => {
    const at = run(factsWith(withWages(500_000 - 26515 + 5050)), "married_filing_separately");
    expect(at.value("schedule-1.1.line.24c")).toBe(15000);
    const above = run(factsWith(withWages(500_000 - 26515 + 5051)), "married_filing_separately");
    expect(above.value("schedule-1.1.line.24c")).toBeUndefined();
  });
  it("is a gap with Social Security benefits: Form 1040 line 6b reads line 25", () => {
    const benefits = row("retirement", makeSocialSecurityFactKey("ssa"), { box5: 12000 });
    const lines = run(factsWith({}, [benefits]));
    expect(lines.gap("schedule-1.1.line.24c")).toContain("Social Security");
  });
});

describe("line 24k (irs-1041k1-inst-2025::sec::box-11-code-a-excess-deductions-on::b01)", () => {
  const key = makeTrustK1FactKey("halvessa-family-trust");
  const k1 = narenwinFacts.find((fact) => fact.key === key)!.value as Record<string, unknown>;
  it("adds box 11 code A of every trust K-1", () => {
    const second = row("k1", makeTrustK1FactKey("second-trust"), {
      ...k1,
      entityName: "Second Trust",
      boxes: [{ box: "11", code: "A", amount: 250.6 }],
    });
    const holding = row("k1", "k1.holding.second-trust", { owner: "taxpayer" });
    expect(run(factsWith({}, [second, holding])).value("schedule-1.1.line.24k")).toBe(2151);
  });
  it("is blank with no K-1", () => {
    expect(run(factsWith({ [key]: null })).value("schedule-1.1.line.24k")).toBeUndefined();
  });
});

describe("no answers, nothing changes", () => {
  it("without the new answers the lines are blank and Schedule 1 still files for line 7", () => {
    const removed: Change = Object.fromEntries(
      [
        ...Object.values(OTHER_INCOME_KEYS),
        ADJUSTMENT_KEYS.personalPropertyRentalExpenses,
        ADJUSTMENT_KEYS.chaplain403bContributions,
        makeGovernmentPaymentsFactKey("oregon-dor", "refund-2024"),
        makeTrustK1FactKey("halvessa-family-trust"),
      ].map((key) => [key, null]),
    );
    const lines = run(factsWith({ ...removed, [W2_KEY]: { ...homeCareW2, box12: undefined } }));
    for (const line of ["1", "8j", "8l", "8m", "8q", "8r", "8s", "8t", "8u", "8v"]) {
      expect(lines.value(`schedule-1.0.line.${line}`)).toBeUndefined();
    }
    for (const line of ["24b", "24c", "24g", "24k"]) {
      expect(lines.value(`schedule-1.1.line.${line}`)).toBeUndefined();
    }
    expect(lines.value("schedule-1.0.line.7")).toBe(4800);
    // 1040-F22: the Larkspur W-2's box 11 asks how much of box 1 is a pension, so line 1a waits.
    expect(lines.value("form-1040.line.1a")).toBeUndefined();
    expect(lines.files?.ok && lines.files.value).toBe(true);
  });
});
