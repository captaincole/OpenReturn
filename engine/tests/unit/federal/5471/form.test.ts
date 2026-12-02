/*
 * Form 5471 on a whole return: who files, the copies, the answers it waits
 * for, the parts an individual leaves blank, and the amounts on Schedule 1
 * and Form 1040. The synthetic aeldra scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  SPOUSE_KEYS,
  type ForeignCorporationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { copyOf } from "../../../../src/federal/5471/copy.js";
import type { Form5471FilingInfo } from "../../../../src/federal/5471/filingInfo.js";
import { form5471Spec } from "../../../../src/federal/5471/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { aeldraScenario as base } from "../../../scenarios/synthetic/aeldra/index.js";

const CORRIB = makeForeignCorporationFactKey("corrib-outdoor-supply");
const CORRIB_FORM_8992_ROW = makeCfcTestedItemFactKey("corrib-outdoor-supply");
const corrib = base.facts.find((fact) => fact.key === CORRIB)!.value as ForeignCorporationFactValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const withoutScheduleP = [
  ...base.decisions,
  decision("decisions.scope.must_file_5471_schedule_p", false),
];

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The facts about Corrib: its own fact, its separate schedules and its Form 8992 row. */
const isAboutCorrib = (key: string) => key.startsWith(CORRIB) || key === CORRIB_FORM_8992_ROW;

/* The base facts with the corporation replaced (undefined drops every fact about it) and extra facts added. */
function factsWith(
  corporation: Partial<ForeignCorporationFactValue> | undefined,
  extra: TaxFactRow[] = [],
) {
  const kept = base.facts
    .filter((fact) => corporation !== undefined || !isAboutCorrib(fact.key))
    .map((fact) =>
      fact.key === CORRIB ? { ...fact, value: { ...corrib, ...corporation } } : fact,
    );
  return [...kept, ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-5471-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-5471", id);
  const missing = result.forms.get("form-5471")?.missingInputs ?? [];
  return { files, field, value, line, missing, info: result.filingInfo };
}

describe("who files", () => {
  it("a foreign corporation fact with a category files Form 5471", () => {
    expect(evaluate(base.facts).files("form-5471")).toBe(true);
  });

  it("no foreign corporation fact: no Form 5471, and Schedule 1 has no line 8n or 8z", () => {
    const { files, value } = evaluate(factsWith(undefined));
    expect(files("form-5471")).toBe(false);
    expect(files("schedule-1")).toBe(false);
    expect(value("schedule-1", "0.line.8n")).toBeUndefined();
    expect(value("form-1040", "line.8")).toBeUndefined();
  });

  it("a corporation with no category (every exception applies) files no Form 5471", () => {
    expect(evaluate(factsWith({ categories: [] })).files("form-5471")).toBe(false);
  });

  it("no category but Schedule I amounts (another person files for her): line 8n is a gap, never a silent blank", () => {
    const { files, field } = evaluate(factsWith({ categories: [] }));
    expect(files("form-5471")).toBe(false);
    expect(files("schedule-1")).toBe(true);
    expect(isGap(field("schedule-1", "0.line.8n"))).toBe(true);
  });

  it("no category and no Schedule I amounts: Schedule 1 has no line 8n", () => {
    const { files, value } = evaluate(factsWith({ categories: [], shareholderIncome: undefined }));
    expect(files("schedule-1")).toBe(false);
    expect(value("schedule-1", "0.line.8n")).toBeUndefined();
  });

  it("the spouse's corporation is not on a return that is not joint", () => {
    expect(evaluate(factsWith({ owner: "spouse" })).files("form-5471")).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_5471", false)];
    expect(evaluate(base.facts, decisions).files("form-5471")).toBe(false);
  });
});

describe("one copy per corporation", () => {
  const second: ForeignCorporationFactValue = {
    ...corrib,
    name: "Shannon Kayak Works Limited",
    referenceId: "SHANNON2024",
    shareholderIncome: {
      ...corrib.shareholderIncome!,
      foreignPersonalHoldingCompanyIncome: 1000,
      foreignBaseCompanySalesIncome: undefined,
      section956Amount: undefined,
      factoringIncome: 4000,
      ptepExchangeGainOrLoss: -200,
    },
  };
  const facts = factsWith({}, [
    row("foreign", makeForeignCorporationFactKey("shannon-kayak"), second),
  ]);

  it("counts two copies, and the second copy prints the second corporation", () => {
    const info = evaluate(facts).info as Form5471FilingInfo;
    expect(form5471Spec.copies?.count(info)).toBe(2);
    const second = form5471Spec.copies?.select(info, 1);
    expect(second && copyOf(second)?.fact.name).toBe("Shannon Kayak Works Limited");
  });

  it("line 8n adds every Schedule I, factoring income included", () => {
    const { value } = evaluate(facts);
    expect(value("schedule-1", "0.line.8n")).toBe(6250 + 84600 + 15000 + 1000 + 4000);
  });

  it("line 8z waits while the second corporation's Schedule P waits for its answers", () => {
    const { value } = evaluate(facts);
    expect(value("schedule-1", "0.line.8z")).toBeUndefined();
  });

  it("with Schedule P decided off, line 8z nets each copy's stated gain and loss", () => {
    const gain = { ...corrib.shareholderIncome!, ptepExchangeGainOrLoss: 640 };
    const stated = factsWith({ shareholderIncome: gain }, [
      row("foreign", makeForeignCorporationFactKey("shannon-kayak"), second),
    ]);
    const { value } = evaluate(stated, withoutScheduleP);
    expect(value("schedule-1", "0.line.8z")).toBe(640 - 200);
  });
});

describe("line 6 from separate Schedule P (irs-5471-inst-2025::sec::line-6::b01)", () => {
  it("prints Schedule P's section 986(c) gain and sends it to line 8z; a stated amount is not read", () => {
    const income = { ...corrib.shareholderIncome!, ptepExchangeGainOrLoss: 9999 };
    const { line, value } = evaluate(factsWith({ shareholderIncome: income }));
    expect(line("5.schedule_i.6_exchange_gain_loss_ptep")).toBe(640);
    expect(value("schedule-1", "0.line.8z")).toBe(640);
  });

  it("while Schedule P waits for its answers, line 6 and line 8z wait", () => {
    const facts = base.facts.filter((fact) => fact.key !== `${CORRIB}.schedule_p`);
    const { line, value } = evaluate(facts);
    expect(line("5.schedule_i.6_exchange_gain_loss_ptep")).toBeUndefined();
    expect(value("schedule-1", "0.line.8z")).toBeUndefined();
  });

  it("with Schedule P decided off, line 6 is the stated amount in whole dollars, as the copy prints it (irs-1040-inst-2025::sec::rounding-off-to-whole::b01)", () => {
    const income = { ...corrib.shareholderIncome!, ptepExchangeGainOrLoss: 640.6 };
    const { line, value } = evaluate(factsWith({ shareholderIncome: income }), withoutScheduleP);
    expect(line("5.schedule_i.6_exchange_gain_loss_ptep")).toBe(641);
    expect(value("schedule-1", "0.line.8z")).toBe(641);
    expect(value("schedule-1", "0.line.9")).toBe(6250 + 84600 + 15000 + 641);
  });
});

describe("California's Schedule CA takes line 8n back out", () => {
  const resident = [
    ...base.decisions.filter(
      (each) =>
        each.decisionKey !== "decisions.scope.must_file_ca_540" &&
        each.decisionKey !== "decisions.scope.ca_residency",
    ),
    decision("decisions.scope.must_file_ca_540", true),
    decision("decisions.scope.ca_residency", "full_year"),
  ];

  it("line 8n column A copies Schedule 1 line 8n and column B subtracts it (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03)", () => {
    const { value } = evaluate(base.facts, resident);
    const inclusion = 6250 + 84600 + 15000;
    expect(value("schedule-ca", "1.line.b8n_federal")).toBe(inclusion);
    expect(value("schedule-ca", "1.line.b8n_subtractions")).toBe(inclusion);
    expect(value("schedule-ca", "2.line.b9a_subtractions")).toBe(inclusion);
  });

  it("with no Form 5471 both columns are blank", () => {
    const { value } = evaluate(factsWith(undefined), resident);
    expect(value("schedule-ca", "1.line.b8n_federal")).toBeUndefined();
    expect(value("schedule-ca", "1.line.b8n_subtractions")).toBeUndefined();
  });
});

describe("answers the form waits for", () => {
  it("a Category 4 filer without Schedule C answers: the lines are blank and the fact is missing", () => {
    const { line, missing } = evaluate(factsWith({ incomeStatement: undefined }));
    expect(missing).toContain(CORRIB);
    expect(line("2.schedule_c.10_total_income_us_dollars")).toBeUndefined();
    expect(line("3.schedule_f.14_total_assets_col_b")).toBe(972057);
  });

  it("a Schedule C line with no functional currency amount holds that column", () => {
    const statement = { ...corrib.incomeStatement!, grossReceipts: { usDollars: 723200 } };
    const { line, missing } = evaluate(factsWith({ incomeStatement: statement }));
    expect(missing).toContain(CORRIB);
    expect(line("2.schedule_c.10_total_income_functional_currency")).toBeUndefined();
    expect(line("2.schedule_c.10_total_income_us_dollars")).toBe(224305);
  });

  it("no EIN and no reference ID: the fact is missing (::item-h-person-s-on-whose-behalf-this::b03)", () => {
    expect(evaluate(factsWith({ referenceId: undefined })).missing).toContain(CORRIB);
  });

  it("a Schedule I that waits keeps line 8n blank", () => {
    const { value, missing } = evaluate(factsWith({ shareholderIncome: undefined }));
    expect(missing).toContain(CORRIB);
    expect(value("schedule-1", "0.line.8n")).toBeUndefined();
  });

  it("the base scenario waits for nothing", () => {
    expect(evaluate(base.facts).missing).toEqual([]);
  });
});

describe("what each category prints", () => {
  it("a Category 3 filer prints Schedules A to G but no Schedule I, and nothing reaches line 8n", () => {
    const { line, value } = evaluate(factsWith({ categories: ["3"] }));
    expect(line("0.header.b_category_3")).toBe(true);
    expect(line("2.schedule_c.22_net_income_per_books_us_dollars")).toBe(89157);
    expect(line("5.schedule_i.1f_foreign_base_sales_income")).toBeUndefined();
    expect(value("schedule-1", "0.line.8n")).toBeUndefined();
  });

  it("a U.S. dollar corporation prints only the U.S. Dollars column of Schedule C", () => {
    const { line } = evaluate(factsWith({ functionalCurrency: "USD" }));
    expect(line("2.schedule_c.1a_gross_receipts_sales_functional_currency")).toBeUndefined();
    expect(line("2.schedule_c.1a_gross_receipts_sales_us_dollars")).toBe(723200);
  });

  it("a dormant corporation's summary filing prints page 1 items 1a to 1d only", () => {
    const { line } = evaluate(factsWith({ dormantSummaryFiling: true }));
    expect(line("0.line.1a_foreign_corporation_name_address")).toContain("Corrib");
    expect(line("0.line.1d_date_of_incorporation")).toBe("06/12/2019");
    expect(line("0.line.1h_functional_currency_code")).toBeUndefined();
    expect(line("0.schedule_a.row1_stock_class_col_a")).toBeUndefined();
    expect(line("5.schedule_i.us_shareholder_name")).toBeUndefined();
  });
});

describe("the parts an individual leaves blank", () => {
  it("Schedule G line 6a is No, 6b to 6d and 19a to 19b are blank", () => {
    const { line } = evaluate(base.facts);
    expect(line("4.schedule_g.6a_fdii_deduction_claimed_no")).toBe(true);
    expect(line("4.schedule_g.6a_fdii_deduction_claimed_yes")).toBeUndefined();
    expect(line("4.schedule_g.6b_fddei_general_property_receipts")).toBeUndefined();
    expect(line("4.schedule_g.19a_covered_debt_instrument_yes")).toBeUndefined();
    expect(line("4.schedule_g.19a_covered_debt_instrument_no")).toBeUndefined();
  });

  it("Schedule I lines 1a and 9 are blank", () => {
    const { line } = evaluate(base.facts);
    expect(line("5.schedule_i.1a_section_964e4_dividend_income")).toBeUndefined();
    expect(line("5.schedule_i.9_hybrid_deduction_accounts_sum")).toBeUndefined();
  });

  it("question 17b and an amount after No stay blank; after Yes they print", () => {
    const answers = corrib.otherInformation!;
    const no = evaluate(
      factsWith({
        otherInformation: {
          ...answers,
          closeTaxYearElection: true,
          section163jDisallowedAmount: 900,
        },
      }),
    );
    expect(no.line("4.schedule_g.17b_close_tax_year_election_yes")).toBeUndefined();
    expect(no.line("4.schedule_g.15_interest_expense_disallowed_163j_amount")).toBeUndefined();
    const yes = evaluate(
      factsWith({
        otherInformation: {
          ...answers,
          extraordinaryReduction: true,
          closeTaxYearElection: true,
          section163jDisallowed: true,
          section163jDisallowedAmount: 900,
          line14Yes: true,
          line14Codes: ["sd", "ded"],
        },
      }),
    );
    expect(yes.line("4.schedule_g.17b_close_tax_year_election_yes")).toBe(true);
    expect(yes.line("4.schedule_g.15_interest_expense_disallowed_163j_amount")).toBe(900);
    expect(yes.line("4.schedule_g.14_instruction_questions_codes")).toBe("SD DED");
  });
});

describe("tables longer than the form", () => {
  it("a fifth class of stock makes Schedule A row 4 a gap", () => {
    const stockClass = corrib.stockClasses![0]!;
    const classes = [1, 2, 3, 4, 5].map((number) => ({
      ...stockClass,
      description: `Class ${number}`,
    }));
    const { field, line } = evaluate(factsWith({ stockClasses: classes }));
    expect(line("0.schedule_a.row3_stock_class_col_a")).toBe("Class 3");
    expect(isGap(field("form-5471", "0.schedule_a.row4_stock_class_col_a"))).toBe(true);
  });
});

describe("dividends on Schedule I", () => {
  it("lines 5a to 5e make Form 1040 line 3b a gap, never a silent blank", () => {
    const income = { ...corrib.shareholderIncome!, otherDividends: 2500 };
    const { field, line } = evaluate(factsWith({ shareholderIncome: income }));
    expect(line("5.schedule_i.5e_other_dividends")).toBe(2500);
    expect(isGap(field("form-1040", "line.3b"))).toBe(true);
  });

  it("with none, line 3b is what it was", () => {
    expect(isGap(evaluate(base.facts).field("form-1040", "line.3b"))).toBe(false);
  });
});

describe("the other spouse in item H on a joint return", () => {
  it("makes line 8n a gap: that spouse's own Schedule I is not printed", () => {
    const joint = [
      ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
      decision("decisions.scope.filing_status", "married_filing_jointly"),
    ];
    const spouse = [
      row("identity", SPOUSE_KEYS.firstName, "Rand"),
      row("identity", SPOUSE_KEYS.lastName, "Thornwick"),
      row("identity", SPOUSE_KEYS.occupation, "Teacher"),
      row("identity", SPOUSE_KEYS.ssn, "400-00-5472"),
    ];
    const otherFilers = [
      {
        name: "Rand Thornwick",
        address: "Austin, TX",
        identifyingNumber: "400-00-5472",
        shareholder: true,
      },
    ];
    const { field, line } = evaluate(factsWith({ otherFilers }, spouse), joint);
    expect(line("0.header.h_row1_name_col_1")).toBe("Rand Thornwick");
    expect(isGap(field("schedule-1", "0.line.8n"))).toBe(true);
  });
});
