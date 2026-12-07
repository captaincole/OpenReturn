/*
 * Form 8993 on a whole return: only the explicit decision files it, a decision
 * with no section 250 fact waits for the fact, the header names the filer,
 * and lines 24 and 29 give the section 962 tax on Form 1040 line 16
 * (federal/section962Tax.ts). The synthetic tamra scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  FORM_1118_FILER_KEY,
  SECTION_250_DEDUCTION_FACT_KEY,
  makeCfcTestedItemFactKey,
  makeForm1118CategoryFactKey,
  type CfcTestedItemValue,
  type Form1118CategoryValue,
  type Form1118FilerValue,
  type Section250DeductionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { tamraScenario as base } from "../../../scenarios/synthetic/tamra/index.js";

const MUST_FILE = "decisions.scope.must_file_8993";
const isSection250 = (fact: TaxFactRow) => fact.key === SECTION_250_DEDUCTION_FACT_KEY;
const withoutDecision = base.decisions.filter((row) => row.decisionKey !== MUST_FILE);

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8993-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const fields1040 = (): Record<string, string> =>
    Object.fromEntries(
      (form("form-1040")?.fields ?? []).map((each) => [each.fieldId, JSON.stringify(each.result)]),
    );
  return { files, field, value, missing: form("form-8993")?.missingInputs, fields1040 };
}

describe("Form 8993 who files", () => {
  it("files by the explicit decision: the GILTI deduction, Parts I and II blank", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-8993")).toBe(true);
    expect(run.value("form-8993", "0.part1.8_dii")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.20_foreign_derived_ratio")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.28_fdii_deduction")).toBe(0);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(150_000);
  });

  it("the fact alone files nothing: only the decision does", () => {
    expect(evaluate(base.facts, withoutDecision).files("form-8993")).toBe(false);
  });

  it("the decision set false turns it off", () => {
    const run = evaluate(base.facts, [...withoutDecision, decision(MUST_FILE, false)]);
    expect(run.files("form-8993")).toBe(false);
  });

  it("a decision with no section 250 fact waits for the fact, every line blank", () => {
    const run = evaluate(base.facts.filter((fact) => !isSection250(fact)));
    expect(run.files("form-8993")).toBe(true);
    expect(run.missing).toContain(SECTION_250_DEDUCTION_FACT_KEY);
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBeUndefined();
  });
});

/*
 * Decision 8993-3: a 962 electing individual takes only the GILTI part of the
 * deduction (cfr-26-2025::sec::s1.962-1::b-1-i-B). A stated DEI and FDDEI
 * (line 8 $850,000, line 19 $670,000) once made line 28 $103,156 and cut line
 * 29 to $97,459 through the limitation.
 */
describe("Form 8993 on an individual's return (8993-3)", () => {
  const withCorporateParts = (fact: TaxFactRow): TaxFactRow => ({
    ...fact,
    value: {
      ...(fact.value as Section250DeductionFactValue),
      deductionEligibleIncome: {
        grossIncome: 1_200_000,
        qualifiedBusinessAssetInvestment: 3_500_000,
      },
      foreignDerivedIncome: { grossReceipts: { generalProperty: 670_000 } },
    },
  });
  const facts = base.facts.map((fact) => (isSection250(fact) ? withCorporateParts(fact) : fact));
  const result = (id: string) =>
    evaluateScenario({
      filing: { id: "form-8993-test", taxYear: base.taxYear },
      facts,
      decisions: base.decisions,
      authEmail: null,
    })
      .forms.get("form-8993")
      ?.fields.find((each) => each.fieldId === `form-8993.${id}`)?.result;

  it("a stated Part I or II is unsupported, with the reason", () => {
    for (const id of ["0.part1.1_gross_income", "0.part1.8_dii", "0.part2.9a_col_a"]) {
      const found = result(id);
      expect(found?.ok).toBe(false);
      expect(found?.ok === false && found.reason).toContain("section 962 electing individual");
    }
  });

  it("FDII is 0 and does not reduce the GILTI deduction", () => {
    const run = evaluate(facts);
    expect(run.value("form-8993", "0.part3.21_fdii")).toBe(0);
    expect(run.value("form-8993", "0.part3.23_total_fdii_and_gilti")).toBe(250_000);
    expect(run.value("form-8993", "0.part3.27_gilti_reduction")).toBe(0);
    expect(run.value("form-8993", "0.part3.28_fdii_deduction")).toBe(0);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(150_000);
  });
});

describe("Form 8993 header", () => {
  it("names the filer and gives the SSN (the PDF prints it with dashes: expected.ts)", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-8993", "0.header.name_of_person_filing")).toBe("Tamra Quillfeather");
    expect(run.value("form-8993", "0.header.identifying_number")).toBe("400008993");
  });
});

/* Form 1040 line 16, its box 3 and the lines that read it: a gap or blank with the election (federal/section962.ts). */
/* The lines the section 962 tax changes: line 16 with its box 3, the lines that add it, and a refund that becomes an amount owed. */
const SECTION_962_FIELDS = [
  "form-1040.line.16_from_other_form",
  "form-1040.line.16_other_form_number",
  "form-1040.line.16",
  "form-1040.line.18",
  "form-1040.line.22",
  "form-1040.line.24",
  "form-1040.line.34",
  "form-1040.line.35a",
  "form-1040.line.37",
];

describe("Form 8993 and the section 962 tax on Form 1040 line 16", () => {
  it("tamra: 21% of line 24 less line 29, (420,000 − 150,000) × 21% = 56,700, is added to line 16", () => {
    const filed = evaluate(base.facts);
    const notFiled = evaluate(
      base.facts.filter((fact) => !isSection250(fact)),
      withoutDecision,
    );
    expect(notFiled.files("form-8993")).toBe(false);
    const before = notFiled.fields1040();
    const after = filed.fields1040();
    const changed = Object.keys(after).filter((key) => after[key] !== before[key]);
    expect(changed).toEqual(SECTION_962_FIELDS);
    const valueOf = (fields: Record<string, string>, id: string) =>
      JSON.parse(fields[`form-1040.${id}`]!).value;
    expect(valueOf(before, "line.16")).toBe(33467);
    expect(valueOf(after, "line.16")).toBe(33467 + 56700);
    expect(valueOf(after, "line.16_other_form_number")).toBe("962 56,700");
    expect(valueOf(before, "line.34")).toBe(533);
    expect(valueOf(after, "line.37")).toBe(90167 - 34000);
  });
});

describe("Form 8993 links to Form 8992 (line 22) and Form 1118 (line 29)", () => {
  const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category,
    key,
    value,
  });

  const cfcTested: CfcTestedItemValue = {
    name: "Quillfeather Overseas Ltd",
    referenceId: "QF-CFC-01",
    testedIncomeOrLoss: 100_000,
    proRataShare: 100_000,
    proRataShareOfQbai: 0,
    proRataShareOfTestedInterestExpense: 0,
  };

  const filer1118: Form1118FilerValue = {
    name: "Tamra Quillfeather",
    identifyingNumber: "400-00-8993",
    method: "accrued",
    taxableIncome: 200_000,
    usIncomeTax: 42_000,
  };

  const cfcInfo = {
    name: "Quillfeather Overseas Ltd",
    identifyingNumber: "QF-CFC-01",
    taxYearEnd: "202512",
    country: "NL",
    currency: "EUR",
  };

  const giltiCategory = (
    code: "951A" | "RBT 951A",
    testedTaxes: number,
  ): Form1118CategoryValue => ({
    code,
    ...(code === "RBT 951A" ? { country: "NL" } : {}),
    rows: [{ aggregateCode: "951A", inclusions: 100_000 }],
    scheduleD: {
      corporations: [
        {
          ...cfcInfo,
          proRataTestedIncome: 100_000,
          testedIncome: 100_000,
          testedForeignIncomeTaxes: testedTaxes,
        },
      ],
      inclusions: [100_000],
    },
  });

  const generalCategory: Form1118CategoryValue = {
    code: "GEN",
    rows: [{ identifyingNumber: cfcInfo.identifyingNumber, country: "NL", inclusions: 100_000 }],
    scheduleC: [
      {
        ...cfcInfo,
        subpartFGroup: "FBCSA",
        netIncome: 100_000,
        eligibleTaxes: 40_000,
        inclusion: 100_000,
      },
    ],
  };

  const withStated = (value: Section250DeductionFactValue) =>
    base.facts.map((fact) => (isSection250(fact) ? { ...fact, value } : fact));

  it("reads Form 8992 Part II line 5 for line 22 and sums Form 1118 951A and RBT 951A col 3(b) for line 29, ignoring GEN", () => {
    const facts = [
      ...withStated({ giltiInclusion: 60_000, taxableIncome: 200_000 }),
      factRow("foreign", makeCfcTestedItemFactKey("cfc1"), cfcTested),
      factRow("foreign", FORM_1118_FILER_KEY, filer1118),
      factRow("foreign", makeForm1118CategoryFactKey("gilti"), giltiCategory("951A", 15_000)),
      factRow(
        "foreign",
        makeForm1118CategoryFactKey("rbt-gilti"),
        giltiCategory("RBT 951A", 5_000),
      ),
      factRow("foreign", makeForm1118CategoryFactKey("general"), generalCategory),
    ];
    const decisions = [...base.decisions, decision("decisions.scope.must_file_1118", true)];
    const run = evaluate(facts, decisions);
    expect(run.files("form-8992")).toBe(true);
    expect(run.files("form-1118")).toBe(true);
    // Line 22 = $100,000 from Form 8992 (not stated $60,000); line 29 = 50% × ($100,000 + $15,000 + $5,000) = $60,000.
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBe(100_000);
    expect(run.value("form-8993", "0.part3.23_total_fdii_and_gilti")).toBe(100_000);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(60_000);
  });

  it("uses $0 section 78 gross-up when Form 1118 files with no 951A or RBT 951A copy", () => {
    const facts = [
      ...withStated({
        giltiInclusion: 100_000,
        taxableIncome: 200_000,
        section78GrossUpOnGilti: 50_000,
      }),
      factRow("foreign", FORM_1118_FILER_KEY, filer1118),
      factRow("foreign", makeForm1118CategoryFactKey("general"), generalCategory),
    ];
    const decisions = [...base.decisions, decision("decisions.scope.must_file_1118", true)];
    const run = evaluate(facts, decisions);
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBe(100_000);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(50_000);
  });

  it("waits on lines 22, 23, 25–27, 29 and Form 1040 line 16 while Form 8992 waits", () => {
    const incompleteCfc = { ...cfcTested, proRataShare: undefined };
    const facts = [
      ...base.facts,
      factRow("foreign", makeCfcTestedItemFactKey("cfc1"), incompleteCfc),
    ];
    const run = evaluate(facts);
    expect(run.files("form-8992")).toBe(true);
    expect(run.value("form-8993", "0.part3.24_taxable_income")).toBe(420_000);
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.23_total_fdii_and_gilti")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBeUndefined();
    expect(run.value("form-1040", "line.16")).toBeUndefined();
  });

  it("propagates a Form 8992 gap to lines 22, 23, 25–27, 29 and Form 1040 line 16", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_8992", true),
      decision("decisions.scope.must_file_8992_schedule_a", false),
    ];
    const run = evaluate(base.facts, decisions);
    expect(run.value("form-8993", "0.part3.24_taxable_income")).toBe(420_000);
    for (const id of [
      "0.part3.22_gilti_inclusion",
      "0.part3.23_total_fdii_and_gilti",
      "0.part3.25_excess_over_taxable_income",
      "0.part3.26_fdii_reduction",
      "0.part3.27_gilti_reduction",
      "0.part3.29_gilti_deduction",
    ]) {
      expect(run.field("form-8993", id)?.ok).toBe(false);
    }
    expect(run.field("form-1040", "line.16")?.ok).toBe(false);
  });

  it("waits on line 29 and Form 1040 line 16 while Form 1118 waits", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_1118", true)];
    const run = evaluate(base.facts, decisions);
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBe(250_000);
    expect(run.value("form-8993", "0.part3.24_taxable_income")).toBe(420_000);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBeUndefined();
    expect(run.value("form-1040", "line.16")).toBeUndefined();
  });

  it("propagates a Form 1118 951A copy gap to line 29 and Form 1040 line 16", () => {
    const tooManyRows: Form1118CategoryValue = {
      code: "951A",
      rows: [
        { aggregateCode: "951A", inclusions: 25_000 },
        { aggregateCode: "951A", inclusions: 25_000 },
        { aggregateCode: "951A", inclusions: 25_000 },
        { aggregateCode: "951A", inclusions: 25_000 },
      ],
    };
    const facts = [
      ...base.facts,
      factRow("foreign", FORM_1118_FILER_KEY, filer1118),
      factRow("foreign", makeForm1118CategoryFactKey("gilti"), tooManyRows),
    ];
    const decisions = [...base.decisions, decision("decisions.scope.must_file_1118", true)];
    const run = evaluate(facts, decisions);
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBe(250_000);
    expect(run.field("form-8993", "0.part3.29_gilti_deduction")?.ok).toBe(false);
    expect(run.field("form-1040", "line.16")?.ok).toBe(false);
  });
});
