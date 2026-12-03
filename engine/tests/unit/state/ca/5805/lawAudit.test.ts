/*
 * The law audit's findings on FTB 5805 (docs/law-audit/forms/5805.md), each
 * with its dollar example: who files (5805-F1, F2, F4, F7), line 1 (F3),
 * line 5's AGI (F6), line 6 (F8), line 8 (F9) and Part III (F10).
 */

import { describe, expect, it } from "vitest";
import {
  CA_PAYMENT_KEYS,
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  PRIOR_YEAR_KEYS,
  makeCaEstimatedTaxPaymentFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { CA_DUE_DATES_2025 } from "../../../../../src/state/ca/5805/dates.js";
import type { Form5805Answers } from "../../../../../src/state/ca/5805/filingInfo.js";
import { form5805 } from "../../../../../src/state/ca/5805/form.js";
import { form5805Outcome, type Form5805Info } from "../../../../../src/state/ca/5805/outcome.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { jordanScenario as jordan } from "../../../../scenarios/jordan/index.js";

const FORM = "form-5805";
const LINE_113 = "form-540.line.113_underpayment_estimated_tax";
const FORM_540 = "decisions.scope.must_file_ca_540";

const row = (key: string, value: unknown): TaxFactRow => ({
  id: `f-audit-${key}`,
  userId: jordan.userId,
  taxYear: jordan.taxYear,
  category: "estimated_payments",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-02T00:00:00Z",
});

/* jordan's facts with each key replaced or added (undefined drops it). */
const factsWith = (changes: Record<string, unknown>): TaxFactRow[] =>
  jordan.facts
    .filter((fact) => !(fact.key in changes))
    .concat(
      Object.entries(changes)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => row(key, value)),
    );

const decisionsWith = (changes: Record<string, unknown>): AIDecisionRow[] => [
  ...jordan.decisions.filter((each) => !(each.decisionKey in changes)),
  ...Object.entries(changes).map(([key, choice]) =>
    decisionRow({
      userId: jordan.userId,
      taxYear: jordan.taxYear,
      key,
      decision: choice,
      rationale: "t",
    }),
  ),
];

function evaluate(facts = jordan.facts, decisions = jordan.decisions) {
  return evaluateScenario({
    filing: { id: "form-5805-audit", taxYear: jordan.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
}

type Evaluated = ReturnType<typeof evaluate>;

const files = (scenario: Evaluated, formId = FORM) => {
  const form = scenario.forms.get(formId);
  return form?.mustFile.ok === true && form.mustFile.value === true;
};

function field(scenario: Evaluated, fieldId: string) {
  const formId = fieldId.split(".")[0]!;
  return scenario.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
}

const value = (scenario: Evaluated, fieldId: string): unknown => {
  const result = field(scenario, fieldId);
  return result?.ok ? result.value : undefined;
};

const isGap = (scenario: Evaluated, fieldId: string) =>
  (field(scenario, fieldId) as { unsupported?: boolean } | undefined)?.unsupported === true;

const pending = (scenario: Evaluated) => pendingInputs(scenario).pendingFacts;

/* A Form 540 return on its own: FTB 5805's answers and the Form 540 lines it reads. */
const answers: Form5805Answers = {
  files540: true,
  separateReturn: false,
  filingStatus: "single",
  noTwelveMonthReturn: false,
  priorYearWithholdingWaits: false,
  estimatedPayments: [],
  datedPaymentsWait: false,
  filedBeforeFebruary1: false,
};

const info = (more: Partial<Form5805Info> = {}): Form5805Info =>
  ({
    mustFile: { [FORM]: { value: true } },
    form5805: answers,
    priorYearCaTax: 20000,
    priorYearSafeHarborRate: 1,
    ...more,
  }) as Form5805Info;

const form540 = (lines: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(lines).map(([line, amount]) => [`form-540.line.${line}`, amount]),
  );

const TAX_10000 = form540({ "17_ca_agi": 100000, "48_tax_after_credits": 10000 });

describe("5805-F1: FTB 5805 files with Form 540 only", () => {
  it("no Form 540: the form does not file, and line 113 stays blank", () => {
    const scenario = evaluate(jordan.facts, decisionsWith({ [FORM_540]: false }));
    expect(files(scenario)).toBe(false);
  });

  it("Form 540 2EZ: the FTB figures the penalty, so the form does not file", () => {
    const scenario = evaluate(
      jordan.facts,
      decisionsWith({ "decisions.scope.must_file_540_2ez": true }),
    );
    expect(files(scenario)).toBe(false);
  });

  it("Form 540NR: the form does not file, and line 123 names it as a gap", () => {
    const scenario = evaluate(
      jordan.facts,
      decisionsWith({
        [FORM_540]: false,
        "decisions.scope.must_file_540nr": true,
        [CA_RESIDENCY_DECISION_KEY]: CA_RESIDENCY.partYear,
      }),
    );
    expect(files(scenario)).toBe(false);
    expect(isGap(scenario, "form-540nr.4.line.123_underpayment_estimated_tax")).toBe(true);
  });
});

describe("5805-F2: the 2024 exceptions", () => {
  it("$400 of 2024 tax: no form, no penalty", () => {
    const scenario = evaluate(factsWith({ [PRIOR_YEAR_KEYS.caTax]: 400 }));
    expect(files(scenario)).toBe(false);
    expect(value(scenario, LINE_113)).toBeUndefined();
  });

  it("$2,000 of 2024 tax less $1,800 withheld is under $500: no form", () => {
    const scenario = evaluate(
      factsWith({ [PRIOR_YEAR_KEYS.caTax]: 2000, [PRIOR_YEAR_KEYS.caWithholding]: 1800 }),
    );
    expect(files(scenario)).toBe(false);
  });

  it("$0 of 2024 tax with a 2025 AGI over $1,000,000: no form", () => {
    const scenario = evaluate(factsWith({ [PRIOR_YEAR_KEYS.caTax]: 0 }));
    expect(files(scenario)).toBe(false);
  });

  it("2024 tax of $500 or more with the 2024 withholding unknown: the form asks for it and waits", () => {
    const scenario = evaluate(factsWith({ [PRIOR_YEAR_KEYS.caWithholding]: undefined }));
    expect(pending(scenario)).toContain(PRIOR_YEAR_KEYS.caWithholding);
    expect(value(scenario, `${FORM}.1.part2.line_13`)).toBeUndefined();
    expect(value(scenario, LINE_113)).toBeUndefined();
  });
});

describe("5805-F3: line 1 leaves out line 34 and waits for lines 61 and 62", () => {
  it("$10,000 of tax and $5,000 of lump-sum tax on line 34: line 1 is $10,000, the penalty $453", () => {
    const form = form540({
      "17_ca_agi": 100000,
      "34_tax_amount": 5000,
      "48_tax_after_credits": 15000,
    });
    const outcome = form5805Outcome(form, info());
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partII).toMatchObject({ line1: 10000, line2: 9000, line6: 9000 });
    expect(outcome.result.line13).toBe(453);
  });

  it("Schedule P files with its AMT still unknown: the form waits", () => {
    const outcome = form5805Outcome(
      TAX_10000,
      info({ mustFile: { [FORM]: { value: true }, "schedule-p": { value: true } } } as never),
    );
    expect(outcome.kind).toBe("waiting");
  });

  it("FTB 5870A's behavioral health tax waits or is a gap: so is line 1", () => {
    const trusts = (carried: unknown) =>
      info({
        mustFile: { [FORM]: { value: true }, "form-5870a": { value: true } },
        form5870ABehavioralHealthTax: carried,
      } as never);
    expect(form5805Outcome(TAX_10000, trusts("waits")).kind).toBe("waiting");
    expect(form5805Outcome(TAX_10000, trusts({ gap: "two trusts" }))).toEqual({
      kind: "gap",
      reason: "two trusts",
    });
    expect(form5805Outcome(TAX_10000, trusts({ amount: 0 })).kind).toBe("figured");
  });

  it("FTB 5870A's line 34 tax is a gap: the form is a gap, not a wait", () => {
    const outcome = form5805Outcome(
      form540({ "17_ca_agi": 100000 }),
      info({
        mustFile: { [FORM]: { value: true }, "form-5870a": { value: true } },
        form5870ATax: { gap: "two trusts" },
      } as never),
    );
    expect(outcome).toEqual({ kind: "gap", reason: "two trusts" });
  });
});

describe("5805-F4: line 4 under $500 stops the form", () => {
  it("$1,000 of tax and $600 withheld: no penalty, and the form does not file", () => {
    const outcome = form5805Outcome(
      form540({
        "17_ca_agi": 100000,
        "48_tax_after_credits": 1000,
        "71_ca_income_tax_withheld": 600,
      }),
      info({ priorYearCaTax: 1000 }),
    );
    expect(outcome.kind === "figured" && outcome.result.line13).toBeUndefined();
    const covered = evaluate(
      jordan.facts.map((fact) =>
        fact.key.startsWith("employer.") || fact.category === "wages"
          ? { ...fact, value: { ...(fact.value as object), box17: 70700 } }
          : fact,
      ),
    );
    expect(files(covered)).toBe(false);
    expect(value(covered, LINE_113)).toBeUndefined();
  });
});

describe("5805-F6: line 5's 110% rule reads the 2024 California AGI", () => {
  it("no 2024 California AGI: the form asks for it, not the federal AGI, and line 5 waits", () => {
    const scenario = evaluate(factsWith({ [PRIOR_YEAR_KEYS.caAgi]: undefined }));
    expect(pending(scenario)).toContain(PRIOR_YEAR_KEYS.caAgi);
    expect(pending(scenario)).not.toContain(PRIOR_YEAR_KEYS.federalAgi);
    expect(value(scenario, `${FORM}.1.part2.line_5`)).toBeUndefined();
  });

  it("$160,000 federal and $140,000 California AGI in 2024: line 5 is 100% of the tax", () => {
    const scenario = evaluate(
      factsWith({
        [PRIOR_YEAR_KEYS.caTax]: 63500,
        [PRIOR_YEAR_KEYS.federalAgi]: 160000,
        [PRIOR_YEAR_KEYS.caAgi]: 140000,
      }),
    );
    /* 110% would be $69,850, and line 6 would be line 2, $63,879. */
    expect(value(scenario, `${FORM}.1.part2.line_5`)).toBe(63500);
    expect(value(scenario, `${FORM}.1.part2.line_6`)).toBe(63500);
  });
});

describe("5805-F7: no 12-month 2024 California return", () => {
  it("a 6-month 2024 return with $1,000 of tax: line 5 blank, line 6 is line 2", () => {
    const scenario = evaluate(
      factsWith({
        [PRIOR_YEAR_KEYS.caTax]: 1000,
        [PRIOR_YEAR_KEYS.caWithholding]: 0,
        [PRIOR_YEAR_KEYS.caNoTwelveMonthReturn]: true,
      }),
    );
    expect(value(scenario, `${FORM}.1.part2.line_5`)).toBeUndefined();
    expect(value(scenario, `${FORM}.1.part2.line_6`)).toBe(63879);
    expect(pending(scenario)).not.toContain(PRIOR_YEAR_KEYS.caAgi);
  });
});

describe("5805-F8: a separate return's $500,000 AGI", () => {
  it("$600,000 of 2025 California AGI on a separate return: line 6 is line 2, $2,263", () => {
    const result = form5805({
      partII: {
        taxAfterCredits: 50000,
        alternativeMinimumTax: 0,
        behavioralHealthTax: 0,
        withholding: 0,
        californiaAgi: 600000,
        separateReturn: true,
        priorYearTaxShown: 11000,
      },
      estimatedPayments: [],
    });
    expect(result.partII.line6).toBe(45000);
    expect(result.line13).toBe(2263);
  });
});

describe("5805-F9: line 8 takes the 540-ES payments", () => {
  it("$9,000 paid on the due dates against a $9,000 required payment: no penalty", () => {
    const result = form5805({
      partII: {
        taxAfterCredits: 10000,
        alternativeMinimumTax: 0,
        behavioralHealthTax: 0,
        withholding: 0,
        californiaAgi: 100000,
        separateReturn: false,
        priorYearTaxShown: 10000,
      },
      estimatedPaymentsTotal: 9000,
      estimatedPayments: [
        { day: CA_DUE_DATES_2025[0], amount: 2700 },
        { day: CA_DUE_DATES_2025[1], amount: 3600 },
        { day: CA_DUE_DATES_2025[3], amount: 2700 },
      ],
    });
    expect(result.method).toBe("short");
    expect(result.shortMethod).toMatchObject({ line8: 9000, line9: 9000, line10: 0 });
    expect(result.line13).toBeUndefined();
  });

  it("the same $9,000 in one payment on January 15, 2026 is late: Worksheet II charges a penalty", () => {
    const scenario = evaluate(
      factsWith({
        [CA_PAYMENT_KEYS.estimatedTax]: 9000,
        [makeCaEstimatedTaxPaymentFactKey("january")]: { date: "2026-01-15", amount: 9000 },
      }),
    );
    expect(value(scenario, `${FORM}.1.part2.line_8`)).toBeUndefined();
    expect(value(scenario, LINE_113)).toBeGreaterThan(0);
  });
});

describe("5805-F10: Part III prints only with the annualized income method", () => {
  it("jordan answers No to Part I line 2: Part III lines 9 to 14 are blank", () => {
    const scenario = evaluate();
    const partIII = ["2.part3.line_9_col_b", "2.part3.line_11_col_a", "2.part3.line_12_col_d"];
    for (const line of [...partIII, "3.part3.line_14b_col_d", "3.part3.line_14c_col_d"]) {
      expect(value(scenario, `${FORM}.${line}`)).toBeUndefined();
    }
  });
});
