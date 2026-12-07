/*
 * Form 8886 on a whole return: who files, what each copy prints, the cases the
 * engine does not print, and that a return with no reportable transaction is
 * unchanged. The synthetic vasha scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isReportableTransactionFactKey,
  makeReportableTransactionFactKey,
  type ReportableTransactionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { vashaScenario as base } from "../../../scenarios/synthetic/vasha/index.js";
import {
  ANNUITY_WRAPPER,
  FEE_REFUND_PROGRAM,
} from "../../../scenarios/synthetic/vasha/transactions.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report (requiredInputs.test.ts). */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const otherFacts = base.facts.filter((fact) => !isReportableTransactionFactKey(fact.key));
const template = base.facts.find((fact) => isReportableTransactionFactKey(fact.key))!;

const transaction = (
  slug: string,
  value: Partial<ReportableTransactionFactValue> = {},
  from: ReportableTransactionFactValue = ANNUITY_WRAPPER,
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeReportableTransactionFactKey(slug),
  value: { ...from, ...value },
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8886-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-8886") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-8886") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const one = (value: Partial<ReportableTransactionFactValue> = {}) =>
  evaluate([...otherFacts, transaction("t", value)]);

describe("Form 8886 who files", () => {
  it("files for each stated transaction; files nothing with none", () => {
    expect(evaluate(base.facts).files("form-8886")).toBe(true);
    expect(evaluate(otherFacts).files("form-8886")).toBe(false);
  });

  it("an explicit decision false wins over a transaction", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_8886", false));
    expect(run.files("form-8886")).toBe(false);
  });

  it("an explicit decision true with no transaction makes the content lines a gap", () => {
    const run = evaluate(otherFacts, withDecision("decisions.scope.must_file_8886", true));
    expect(run.files("form-8886")).toBe(true);
    expect(run.field("0.line.1a_reportable_transaction_name")).toMatchObject(UNSUPPORTED);
    expect(run.field("1.line.7b_total_tax_benefits")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.taxpayer_name")).toBe("Merrowind, Vasha K");
    expect(run.value("0.header.b_amended_return_no")).toBe(true);
  });

  it("a transaction with an answer missing files and is listed until it is answered", () => {
    const run = one({ description: undefined, publishedGuidance: undefined });
    expect(run.files("form-8886")).toBe(true);
    expect(run.pending).toContain(makeReportableTransactionFactKey("t"));
    expect(run.value("1.line.7e_description_line_1")).toBeUndefined();
    expect(run.value("0.line.3_published_guidance_number")).toBeUndefined();
  });

  it("the scenario's complete transactions wait for nothing", () => {
    expect(evaluate(base.facts).pending.filter(isReportableTransactionFactKey)).toEqual([]);
  });
});

describe("Form 8886 lines", () => {
  it("one Form 8886 leaves item A blank", () => {
    const run = one();
    expect(run.value("0.header.a_statement_number")).toBeUndefined();
    expect(run.value("0.header.a_statement_count")).toBeUndefined();
  });

  it("line 3 prints only with box 2a or 2e", () => {
    const listed = one({ types: ["listed"], publishedGuidance: "Notice 2017-10" });
    expect(listed.value("0.line.2a_listed")).toBe(true);
    expect(listed.value("0.line.3_published_guidance_number")).toBe("Notice 2017-10");
    const confidential = one({ types: ["confidential"], publishedGuidance: "Notice 2017-10" });
    expect(confidential.value("0.line.3_published_guidance_number")).toBeUndefined();
  });

  it("the loss box is the taxpayer's answer, never the engine's", () => {
    expect(one({ types: ["loss"] }).value("0.line.2d_loss")).toBe(true);
    expect(one().value("0.line.2d_loss")).toBeUndefined();
  });

  it("an S corporation column checks only its box; 'Other' prints only when checked", () => {
    const run = one({
      entities: [{ type: "s_corporation", name: "S", k1Received: false }],
      taxBenefits: ["deductions"],
    });
    expect(run.value("0.line.5a_s_corporation_col_a")).toBe(true);
    expect(run.value("0.line.5a_partnership_col_a")).toBeUndefined();
    expect(run.value("0.line.5d_k1_received_date_col_a")).toBe("none");
    expect(run.value("0.line.5b_entity_name_col_b")).toBeUndefined();
    expect(run.value("1.line.7a_deductions")).toBe(true);
    expect(run.value("1.line.7a_other_description")).toBeUndefined();
  });

  it("no entity, fee or party leaves lines 5, 6 and 8 blank", () => {
    const run = one({ entities: undefined, feeRecipients: undefined, parties: undefined });
    expect(run.value("0.line.5b_entity_name_col_a")).toBeUndefined();
    expect(run.value("0.line.6a_fees_paid")).toBeUndefined();
    expect(run.value("1.line.8a_party_name")).toBeUndefined();
  });

  it("a party with no box checked still prints (DECISION 1 in QUESTIONS.md)", () => {
    const run = one({ parties: [{ name: "Broker", description: "Placed the order." }] });
    expect(run.value("1.line.8a_party_name")).toBe("Broker");
    expect(run.value("1.line.8a_tax_exempt")).toBeUndefined();
    expect(run.value("1.line.8a_description_line_1")).toBe("Placed the order.");
  });

  it("prohibited upon-request statements never print and leave the transaction pending", () => {
    const run = one({
      name: "Information provided upon request",
      taxBenefits: ["other"],
      otherTaxBenefit: "Available upon request",
      description: "Details available upon request.",
      parties: [{ name: "Broker", description: "Information will be provided upon request" }],
    });
    expect(run.pending).toContain(makeReportableTransactionFactKey("t"));
    expect(run.value("0.line.1a_reportable_transaction_name")).toBeUndefined();
    expect(run.value("1.line.7a_other_description")).toBeUndefined();
    expect(run.value("1.line.7e_description_line_1")).toBeUndefined();
    expect(run.value("1.line.8a_description_line_1")).toBeUndefined();
  });

  it("ordinary prose mentioning 'upon request' prints normally without waiting", () => {
    const text = "The advisor refunds its fee upon request if the deferral is not sustained.";
    const run = one({ description: text });
    expect(run.pending).not.toContain(makeReportableTransactionFactKey("t"));
    expect(run.value("1.line.7e_description_line_1")).toBe(text);
  });

  it("line 1b rejects non-YYYY initialYear values and flags the transaction pending", () => {
    for (const bad of [25, 20250]) {
      const run = one({ initialYear: bad });
      expect(run.pending).toContain(makeReportableTransactionFactKey("t"));
      expect(run.value("0.line.1b_initial_year_participated")).toBeUndefined();
    }
  });

  it("line 1b prints comma-separated initialYears for grouped transactions and rejects multiple years when line 4 is 1", () => {
    const grouped = one({ similarTransactions: 2, initialYears: [2024, 2022] });
    expect(grouped.pending).not.toContain(makeReportableTransactionFactKey("t"));
    expect(grouped.value("0.line.1b_initial_year_participated")).toBe("2022, 2024");

    const maxFit = one({
      similarTransactions: 6,
      initialYears: [2020, 2021, 2022, 2023, 2024, 2025],
    });
    expect(maxFit.value("0.line.1b_initial_year_participated")).toBe(
      "2020, 2021, 2022, 2023, 2024, 2025",
    );

    const singleConflict = one({ similarTransactions: 1, initialYears: [2022, 2024] });
    expect(singleConflict.pending).toContain(makeReportableTransactionFactKey("t"));
    expect(singleConflict.value("0.line.1b_initial_year_participated")).toBeUndefined();
  });
});

describe("Form 8886 entries the paper has no room for", () => {
  const entity = { type: "partnership" as const, name: "P", k1Received: false };
  const fee = { name: "F", feesPaid: 1, address: { line1: "1", city: "C", state: "NV", zip: "1" } };
  const party = { name: "P", description: "D" };

  it("a third entity makes every line 5 field a gap", () => {
    const run = one({ entities: [entity, entity, entity] });
    expect(run.field("0.line.5b_entity_name_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.5a_trust_col_b")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.line.6a_advisor_name")).toBe("Ostrander Wealth Structuring LLC");
  });

  it("a third fee recipient makes line 6 a gap", () => {
    const run = one({ feeRecipients: [fee, fee, fee] });
    expect(run.field("0.line.6a_fees_paid")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.6b_advisor_zip")).toMatchObject(UNSUPPORTED);
  });

  it("a third party makes line 8 a gap", () => {
    const run = one({ parties: [party, party, party] });
    expect(run.field("1.line.8a_party_name")).toMatchObject(UNSUPPORTED);
    expect(run.field("1.line.8b_description_line_6")).toMatchObject(UNSUPPORTED);
  });

  it("a description longer than its rows makes every row a gap: 7 rows for 8a, 6 for 8b", () => {
    const seven = Array.from({ length: 7 }, (_, index) => `Row ${index + 1}.`).join("\n");
    const run = one({
      description: `${seven}\nRow 8.`,
      parties: [
        { ...party, description: seven },
        { ...party, description: seven },
      ],
    });
    expect(run.field("1.line.7e_description_line_1")).toMatchObject(UNSUPPORTED);
    expect(run.value("1.line.8a_description_line_7")).toBe("Row 7.");
    expect(run.field("1.line.8b_description_line_1")).toMatchObject(UNSUPPORTED);
  });

  it("more distinct initial years than line 1b holds makes line 1b a gap", () => {
    const run = one({
      similarTransactions: 7,
      initialYears: [2019, 2020, 2021, 2022, 2023, 2024, 2025],
    });
    expect(run.field("0.line.1b_initial_year_participated")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.line.1a_reportable_transaction_name")).toBe(ANNUITY_WRAPPER.name);
  });
});

describe("Form 8886 on a joint return", () => {
  const spouse = (suffix: string, value: string) =>
    identityFact({ userId: base.userId, taxYear: base.taxYear, suffix, value });
  const spouseFacts = [
    spouse("spouse.name.first", "Oren"),
    spouse("spouse.name.last", "Talvane"),
    spouse("spouse.ssn", "400-00-8888"),
    spouse("spouse.occupation", "Geologist"),
  ];

  it("the header names both spouses and the taxpayer's number", () => {
    const run = evaluate(
      [...base.facts, ...spouseFacts],
      withDecision("decisions.scope.filing_status", "married_filing_jointly"),
    );
    expect(run.value("0.header.taxpayer_name")).toBe("Merrowind, Vasha K & Talvane, Oren");
    expect(String(run.value("0.header.identifying_number"))).toContain("8886");
  });
});

describe("Form 8886 copies", () => {
  const spec = getFormSpec("form-8886");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  /* Each copy's field values, evaluated as renderCopies does. */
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

  it("one copy for each transaction, numbered 1 of 2 and 2 of 2 in the order recorded", () => {
    const forms = copies(base.facts);
    expect(forms.map((form) => form.get("form-8886.0.header.a_statement_number"))).toEqual([1, 2]);
    expect(forms.map((form) => form.get("form-8886.0.header.a_statement_count"))).toEqual([2, 2]);
    expect(
      forms.map((form) => form.get("form-8886.0.line.1a_reportable_transaction_name")),
    ).toEqual([ANNUITY_WRAPPER.name, FEE_REFUND_PROGRAM.name]);
  });

  it("the second copy prints the protective disclosure of the contractual protection program", () => {
    const second = copies(base.facts)[1];
    const get = (id: string) => second.get(`form-8886.${id}`);
    expect(get("0.header.c_protective_disclosure")).toBe(true);
    expect(get("0.header.c_initial_year_filer")).toBeUndefined();
    expect(get("0.line.1b_initial_year_participated")).toBe("2023");
    expect(get("0.line.2c_contractual_protection")).toBe(true);
    expect(get("0.line.3_published_guidance_number")).toBeUndefined();
    expect(get("0.line.4_substantially_similar_transactions")).toBe(2);
    expect(get("0.line.6a_fees_paid")).toBe(9800);
    expect(get("0.line.6b_advisor_name")).toBeUndefined();
    expect(get("1.line.7a_deferral")).toBe(true);
    expect(get("1.line.7b_total_tax_benefits")).toBe(36000);
    expect(get("1.line.7c_years_of_tax_benefits")).toBe(3);
    expect(get("1.line.7d_total_investment_or_basis")).toBe(150000);
    expect(get("1.line.7e_description_line_3")).toBeUndefined();
  });
});

describe("Form 8886 changes nothing else", () => {
  it("with no reportable transaction, the form does not file and Form 1040 is the same", () => {
    const withForm = evaluate(base.facts);
    const without = evaluate(otherFacts);
    expect(without.files("form-8886")).toBe(false);
    for (const line of [
      "line.1a",
      "line.9",
      "line.11a",
      "line.15",
      "line.16",
      "line.24",
      "line.34",
    ]) {
      expect(without.value(line, "form-1040")).toBe(withForm.value(line, "form-1040"));
    }
  });
});
