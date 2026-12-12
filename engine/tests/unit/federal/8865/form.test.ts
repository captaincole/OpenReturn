/*
 * Form 8865 on a whole return: who files, one copy per partnership, the
 * statements a category needs, the gaps, and that nothing reaches the
 * individual's own forms. The synthetic bryne scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipStatementsKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipStatementsFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve8865Info } from "../../../../src/federal/8865/resolveInfo.js";
import { form8865Spec } from "../../../../src/federal/8865/spec.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { bryneScenario as base } from "../../../scenarios/synthetic/bryne/index.js";

const FORM = "form-8865";
const DECISION = "decisions.scope.must_file_8865";
const PARTNERSHIP_KEY = makeForeignPartnershipFactKey("montebrisa");
const STATEMENTS_KEY = makeForeignPartnershipStatementsKey("montebrisa");
const isOurs = (fact: TaxFactRow) => fact.key.startsWith("foreign_partnership.");
const otherFacts = base.facts.filter((fact) => !isOurs(fact));
const template = base.facts.find((fact) => fact.key === PARTNERSHIP_KEY)!;
const statementsRow = base.facts.find((fact) => fact.key === STATEMENTS_KEY)!;
const baseValue = template.value as ForeignPartnershipFactValue;

const partnership = (
  slug: string,
  value: Partial<ForeignPartnershipFactValue> = {},
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeForeignPartnershipFactKey(slug),
  value: { ...baseValue, ...value },
});

const statementsOf = (
  slug: string,
  value: ForeignPartnershipStatementsFactValue = statementsRow.value as ForeignPartnershipStatementsFactValue,
): TaxFactRow => ({
  ...statementsRow,
  id: `f-${slug}-statements`,
  key: makeForeignPartnershipStatementsKey(slug),
  value,
});

const decided = (value: boolean): AIDecisionRow => ({
  ...base.decisions[0],
  id: "d-8865",
  decisionKey: DECISION,
  decision: value,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8865-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (id: string) => form(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`);
  const fieldsOf = (formId: string) =>
    Object.fromEntries((form(formId)?.fields ?? []).map((each) => [each.fieldId, each.result]));
  return { result, form, files, field, fieldsOf };
}

const SCHEDULE_B_22 = "2.sched_b.22_ordinary_business_income";
const SCHEDULE_L_14_END = "4.sched_l.14_col_d";
const SCHEDULE_N_16_D = "5.sched_n.16_col_d";

describe("Form 8865 who files (who-must-file::b01)", () => {
  it("files from the partnership fact, with no decision", () => {
    const run = evaluate(base.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.field(SCHEDULE_B_22)?.result).toMatchObject({ ok: true, value: 343264 });
  });

  it("with no partnership fact and no decision, it does not file and asks nothing", () => {
    const run = evaluate(otherFacts);
    expect(run.files(FORM)).toBe(false);
    const pending = pendingInputs(run.result);
    expect(pending.pendingDecisions).not.toContain(DECISION);
  });

  it("a decision of false keeps it off the return", () => {
    expect(evaluate(base.facts, [...base.decisions, decided(false)]).files(FORM)).toBe(false);
  });

  it("the decision with no partnership fact makes every field unsupported", () => {
    const run = evaluate(otherFacts, [...base.decisions, decided(true)]);
    expect(run.files(FORM)).toBe(true);
    const results = run.form(FORM)!.fields.map((each) => each.result);
    expect(results.every((each) => !each.ok && "unsupported" in each)).toBe(true);
  });

  it("a partner in no category files nothing", () => {
    const small = partnership("montebrisa", {
      interest: { ...baseValue.interest, largestPercent: 5, section721cTransferor: false },
      contribution: undefined,
      section6046AEvent: undefined,
    });
    expect(evaluate([...otherFacts, small, statementsRow]).files(FORM)).toBe(false);
  });
});

describe("Form 8865 reaches none of the individual's forms", () => {
  it("every Form 1040 field is the same with and without the partnership", () => {
    const withIt = evaluate(base.facts);
    const without = evaluate(otherFacts);
    expect(withIt.fieldsOf("form-1040")).toEqual(without.fieldsOf("form-1040"));
    expect([withIt.files("schedule-e"), withIt.files("schedule-b")]).toEqual([
      without.files("schedule-e"),
      without.files("schedule-b"),
    ]);
  });
});

describe("Form 8865 statements", () => {
  it("a Category 1 filer with no statements waits on them, and the schedules are blank", () => {
    const run = evaluate([...otherFacts, template]);
    expect(pendingInputs(run.result).pendingFacts).toContain(STATEMENTS_KEY);
    expect(run.field(SCHEDULE_B_22)?.result.ok).toBe(false);
    expect(run.field("0.line.g8b_exchange_rate")?.result).toMatchObject({
      ok: true,
      value: "0.8860",
    });
  });

  it("a Category 2 filer fills Schedule N columns (a) to (c) only, and no Schedule B", () => {
    const category2 = partnership("montebrisa", {
      interest: {
        ...baseValue.interest,
        largestPercent: 20,
        controlledByTenPercentUsPersons: true,
        section721cTransferor: false,
      },
      contribution: undefined,
      section6046AEvent: undefined,
    });
    const run = evaluate([...otherFacts, category2, statementsRow]);
    expect(run.field("0.line.a_category_2")?.result).toMatchObject({ ok: true, value: true });
    expect(run.field("5.sched_n.16_col_a")?.result).toMatchObject({ ok: true, value: 101580 });
    expect(run.field(SCHEDULE_N_16_D)?.result.ok).toBe(false);
    expect(run.field(SCHEDULE_B_22)?.result.ok).toBe(false);
    expect(run.field("0.line.h8a_forms_8858_count")?.result).toMatchObject({ ok: true, value: 0 });
    expect(run.field("1.line.11_small_partnership_no")?.result.ok).toBe(false);
  });

  it("item H11 'Yes' leaves Schedules L, M-1 and M-2 blank; Schedule M still prints", () => {
    const small: ForeignPartnershipStatementsFactValue = {
      incomeStatement: { "1a": 100000, "9": 40000 },
      balanceSheet: { end: { "1": 50000, "21": 50000 } },
      interestAllocation: { end: { "2b": 50000 } },
      netIncomePerBooks: 60000,
    };
    const run = evaluate([...otherFacts, template, statementsOf("montebrisa", small)]);
    expect(run.field("1.line.11_small_partnership_yes")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    expect(run.field(SCHEDULE_L_14_END)?.result.ok).toBe(false);
    expect(run.field("4.sched_m1.1_net_income_per_books")?.result.ok).toBe(false);
    expect(run.field("4.sched_m.2b_col_b")?.result).toMatchObject({ ok: true, value: 56433 });
  });

  it("with receipts under $250,000 and no balance sheet, item H11 and Schedules L and M-1 are gaps", () => {
    // An investment partnership: 180,000 euros of dividends, and no balance sheet stated.
    const noBalanceSheet: ForeignPartnershipStatementsFactValue = {
      distributiveShare: { amounts: { "6a": 180000 } },
      netIncomePerBooks: 180000,
    };
    const run = evaluate([...otherFacts, template, statementsOf("montebrisa", noBalanceSheet)]);
    for (const field of [
      "1.line.11_small_partnership_yes",
      "1.line.11_small_partnership_no",
      SCHEDULE_L_14_END,
      "4.sched_m1.1_net_income_per_books",
    ]) {
      expect(run.field(field)?.result).toMatchObject({ ok: false, unsupported: true });
    }
  });

  it("with receipts of $250,000 or more and no balance sheet, item H11 is 'No' and Schedule L waits", () => {
    const noBalanceSheet: ForeignPartnershipStatementsFactValue = {
      incomeStatement: { "1a": 400000, "9": 40000 },
      netIncomePerBooks: 360000,
    };
    const run = evaluate([...otherFacts, template, statementsOf("montebrisa", noBalanceSheet)]);
    expect(run.field("1.line.11_small_partnership_no")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    expect(run.field(SCHEDULE_L_14_END)?.result.ok).toBe(false);
    expect(run.field(SCHEDULE_L_14_END)?.result).not.toMatchObject({ unsupported: true });
    expect(run.field("4.sched_m1.1_net_income_per_books")?.result.ok).toBe(true);
    expect(run.form(FORM)?.missingInputs).toContain(STATEMENTS_KEY);
  });
});

describe("Form 8865 copies and gaps", () => {
  it("prints one copy for each partnership whose filer files, in the order recorded", () => {
    const second = partnership("lagoon", { name: "Lagoon Fisheries LP" });
    const facts = [...base.facts, second, statementsOf("lagoon")];
    const info = resolve8865Info(makeResolverInputs({ facts, decisions: base.decisions }));
    expect(form8865Spec.copies?.count(info)).toBe(2);
    expect(form8865Spec.copies?.select(info, 1)?.form8865CopyIndex).toBe(1);
    const names = info.form8865Copies?.map((copy) =>
      "partnership" in copy ? copy.partnership.name : "",
    );
    expect(names).toEqual(["Montebrisa Vineyards S.a.s.", "Lagoon Fisheries LP"]);
  });

  it("a currency the engine does not support makes every amount unsupported; the names still print", () => {
    const ringgit = partnership("montebrisa", { functionalCurrency: "MYR" });
    const run = evaluate([...otherFacts, ringgit, statementsRow]);
    expect(run.field(SCHEDULE_B_22)?.result).toMatchObject({ ok: false, unsupported: true });
    expect(run.field("0.line.c_share_other")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("0.line.g1_partnership_name_address")?.result.ok).toBe(true);
  });

  it("a partnership in U.S. dollars prints its amounts as stated and no exchange rate", () => {
    const dollars = partnership("montebrisa", { functionalCurrency: "USD" });
    const run = evaluate([...otherFacts, dollars, statementsRow]);
    expect(run.field("2.sched_b.1a_gross_receipts_sales")?.result).toMatchObject({
      ok: true,
      value: 1240000,
    });
    expect(run.field("0.line.g8b_exchange_rate")?.result.ok).toBe(false);
  });

  it("a fact without a required answer files a copy whose fields are all unsupported", () => {
    const broken = { ...template, value: { ...baseValue, interest: undefined } };
    const run = evaluate([...otherFacts, broken, statementsRow]);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.line.a_category_1")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("more Schedule A-3 rows than the form holds make that schedule's rows unsupported", () => {
    const rows = baseValue.affiliatedPartnerships!;
    const three = partnership("montebrisa", { affiliatedPartnerships: [...rows, rows[0]] });
    const run = evaluate([...otherFacts, three, statementsRow]);
    expect(run.field("1.sched_a3.row_1_col_name")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("1.sched_a1.row_1_col_name")?.result.ok).toBe(true);
  });

  it("item E is checked only when Form 8938 files", () => {
    const counted = partnership("montebrisa", { countedOnForm8938: true });
    const run = evaluate([...otherFacts, counted, statementsRow]);
    expect(run.files("form-8938")).toBe(false);
    expect(run.field("0.line.e_excepted_assets_reported")?.result.ok).toBe(false);
  });

  it("a filing exception emits a gap copy for the omitted Controlled Foreign Partnership Reporting statement (8865-F3)", () => {
    const excepted = partnership("montebrisa", {
      interest: { ...baseValue.interest, section721cTransferor: false },
      contribution: undefined,
      section6046AEvent: undefined,
      filingException: "multiple_category_1_filers",
    });
    const run = evaluate([...otherFacts, excepted]);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.line.a_category_1")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("Item F prints another Category 1 filer; the statement is attached, the K-1 prints, the separate Schedule N is the gap (8865-F4)", () => {
    const otherFiler = {
      name: "Other Control Partner",
      address: "100 Main St, Reno, NV 89501",
      identificationNumber: "400-00-9999",
      category: 1 as const,
      constructiveOwner: false,
    };
    const statementKey = "attachment.8865.other-category-1-filers-statement.montebrisa";
    const run = evaluate([
      ...otherFacts,
      partnership("montebrisa", { otherFilers: [otherFiler] }),
      statementsRow,
    ]);
    expect(run.field("0.line.f_row_1_col_1")?.result).toMatchObject({
      ok: true,
      value: "Other Control Partner",
    });
    expect(run.field("0.line.f_row_1_col_3")?.result).toMatchObject({
      ok: true,
      value: "400-00-9999",
    });
    const box = run.field("0.line.f_row_1_col_4_category_1")?.result;
    expect(box).toMatchObject({ ok: false, unsupported: true });
    expect(box && !box.ok ? box.reason : "").toMatch(/separate Schedule N/);
    expect(run.form(FORM)?.missingInputs).toContain(statementKey);
    expect(run.result.attachments).toContainEqual(
      expect.objectContaining({ key: statementKey, kind: "taxpayer_statement" }),
    );

    // With no Form 1065 to attach from, the other filer gets a Schedule K-1 (Form 8865) copy.
    const noForm1065 = evaluate([
      ...otherFacts,
      partnership("montebrisa", {
        otherFilers: [otherFiler],
        partnershipFiles: { ...baseValue.partnershipFiles, form1065: false },
      }),
      statementsRow,
    ]);
    const k1Names = (noForm1065.result.filingInfo.form8865ScheduleK1Copies ?? []).map((copy) =>
      copy.partner.kind === "other" ? copy.partner.name : "filer",
    );
    expect(k1Names).toContain("Other Control Partner");
  });

  it("Item F is blank for a non-Category-1 filer even when otherFilers is populated (8865-F7)", () => {
    const cat3Only = partnership("montebrisa", {
      interest: {
        ownsDirectInterest: true,
        largestPercent: 25,
        controlledByTenPercentUsPersons: false,
        anotherCategory1Filer: true,
        section721cTransferor: false,
      },
      otherFilers: [
        {
          name: "Other Control Partner",
          address: "100 Main St, Reno, NV 89501",
          category: 1,
          constructiveOwner: false,
        },
      ],
    });
    const run = evaluate([...otherFacts, cat3Only]);
    expect(run.field("0.line.f_row_1_col_1")?.result.ok).toBe(false);
    expect(run.field("0.line.f_row_1_col_1")?.result).not.toHaveProperty("unsupported");
  });

  it("translation failure makes Schedule M-1 and M-2 itemized text rows unsupported (8865-F5)", () => {
    const fiscal = partnership("montebrisa", {
      taxYear: { begins: "07/01/2024", ends: "06/30/2025" },
    });
    const run = evaluate([...otherFacts, fiscal, statementsRow]);
    expect(run.field("4.sched_m1.2_itemize_description")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("4.sched_m2.4_other_increases_itemize")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("translation failure does not run small-partnership test on untranslated amounts to blank Schedules L/M-1/M-2 (8865-F6)", () => {
    const fiscal = partnership("montebrisa", {
      functionalCurrency: "GBP",
      taxYear: { begins: "07/01/2024", ends: "06/30/2025" },
    });
    const gbpStatements: ForeignPartnershipStatementsFactValue = {
      incomeStatement: { "1a": 200000, "9": 50000 },
      balanceSheet: { end: { "1": 800000, "21": 800000 } },
      netIncomePerBooks: 150000,
      capitalAccounts: { beginning: 650000 },
    };
    const run = evaluate([...otherFacts, fiscal, statementsOf("montebrisa", gbpStatements)]);
    expect(run.field("1.line.11_small_partnership_yes")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field(SCHEDULE_L_14_END)?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("4.sched_m1.1_net_income_per_books")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(run.field("4.sched_m2.1_balance_beginning")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("populates filer address lines when Form 8865 is filed separately without Form 1040 (8865-F8)", () => {
    const decisions: AIDecisionRow[] = base.decisions.map((decision) =>
      decision.decisionKey === "decisions.scope.must_file_federal"
        ? { ...decision, decision: false }
        : decision,
    );
    const run = evaluate(base.facts, decisions);
    expect(run.files("form-1040")).toBe(false);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.header.filer_address_street")?.result).toMatchObject({
      ok: true,
      value: "4180 Desert Willow Lane",
    });
    expect(run.field("0.header.filer_address_city")?.result).toMatchObject({
      ok: true,
      value: "Las Vegas",
    });
    expect(run.field("0.header.filer_address_state")?.result).toMatchObject({
      ok: true,
      value: "NV",
    });
    expect(run.field("0.header.filer_address_zip")?.result).toMatchObject({
      ok: true,
      value: "89120",
    });
  });

  it("Category 4 filer alone prints Schedule A constructive ownership rows when box b is checked (8865-F9)", () => {
    const cat4Only = partnership("montebrisa", {
      interest: {
        ownsDirectInterest: true,
        largestPercent: 15,
        controlledByTenPercentUsPersons: false,
        anotherCategory1Filer: false,
        section721cTransferor: false,
      },
      contribution: undefined,
      section6046AEvent: { byContribution: false },
    });
    const run = evaluate([...otherFacts, cat4Only]);
    expect(run.field("1.sched_a.b_owns_constructive_interest")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    expect(run.field("1.sched_a.row_1_col_name")?.result).toMatchObject({
      ok: true,
      value: "Tavian Castellane",
    });
  });

  it("excludes a spouse-owned foreign partnership on a non-joint return (8865-F18)", () => {
    const spouseOwned = partnership("montebrisa", { owner: "spouse" });
    const run = evaluate([...otherFacts, spouseOwned, statementsRow]);
    expect(run.files(FORM)).toBe(false);
  });

  it("omitting both EIN and referenceId or using FOREIGNUS / APPLIED FOR files a gap copy (8865-F22)", () => {
    const missingBoth = partnership("montebrisa", { ein: undefined, referenceId: undefined });
    expect(
      evaluate([...otherFacts, missingBoth]).field("0.line.a_category_1")?.result,
    ).toMatchObject({
      ok: false,
      unsupported: true,
    });
    const foreignUs = partnership("montebrisa", { ein: "FOREIGNUS" });
    expect(evaluate([...otherFacts, foreignUs]).field("0.line.a_category_1")?.result).toMatchObject(
      {
        ok: false,
        unsupported: true,
      },
    );
    const appliedFor = partnership("montebrisa", { ein: " applied for " });
    expect(
      evaluate([...otherFacts, appliedFor]).field("0.line.a_category_1")?.result,
    ).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("Schedule K line 16: checked with the partnership's Form 1065 K-2 and K-3 attached; a gap without Form 1065 (8865-F32)", () => {
    // bryne: Montebrisa files Form 1065 and has international items; his K-1 is its Form 1065 K-1.
    const key = "attachment.8865.form-1065-schedules-k2-k3.montebrisa";
    const run = evaluate(base.facts);
    expect(run.field("3.sched_k.16_schedule_k2_attached")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    expect(run.result.attachments).toContainEqual(
      expect.objectContaining({
        key,
        kind: "from_another_person",
        documentId: "bryne-montebrisa-k2-k3",
      }),
    );
    const waiting = evaluate(base.facts.filter((fact) => fact.key !== key));
    expect(waiting.form(FORM)?.missingInputs).toContain(key);

    // No Form 1065: the filer completes Schedules K-2 and K-3 (Form 8865), which the engine does not fill.
    const noForm1065 = evaluate([
      ...otherFacts,
      partnership("montebrisa", {
        partnershipFiles: { ...baseValue.partnershipFiles, form1065: false },
      }),
      statementsRow,
    ]);
    expect(noForm1065.field("3.sched_k.16_schedule_k2_attached")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(noForm1065.result.attachments.map((each) => each.key)).not.toContain(key);
  });

  it("a non-exempt Category 1 filer omitting capitalAccounts leaves Schedule M-2 waiting and is asked (8865-F36)", () => {
    const noCapitalAccounts: ForeignPartnershipStatementsFactValue = {
      incomeStatement: { "1a": 400000, "9": 40000 },
      balanceSheet: { end: { "1": 1200000, "21": 1200000 } },
      netIncomePerBooks: 360000,
    };
    const run = evaluate([...otherFacts, template, statementsOf("montebrisa", noCapitalAccounts)]);
    expect(run.field("1.line.11_small_partnership_no")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    for (const id of ["4.sched_m2.1_balance_beginning", "4.sched_m2.3_net_income_per_books"]) {
      expect(run.field(id)?.result.ok).toBe(false);
      expect(run.field(id)?.result).not.toMatchObject({ unsupported: true });
    }
    expect(run.field(SCHEDULE_L_14_END)?.result.ok).toBe(true);
    expect(run.form(FORM)?.missingInputs).toContain(STATEMENTS_KEY);
  });

  it("a non-exempt Category 1 filer omitting the year-end balance sheet leaves Schedule L waiting and is asked (8865-F36)", () => {
    const noBalanceSheet: ForeignPartnershipStatementsFactValue = {
      incomeStatement: { "1a": 400000, "9": 40000 },
      netIncomePerBooks: 360000,
      capitalAccounts: { beginning: 650000 },
    };
    const run = evaluate([...otherFacts, template, statementsOf("montebrisa", noBalanceSheet)]);
    expect(run.field("1.line.11_small_partnership_no")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    expect(run.field(SCHEDULE_L_14_END)?.result.ok).toBe(false);
    expect(run.field(SCHEDULE_L_14_END)?.result).not.toMatchObject({ unsupported: true });
    expect(run.field("4.sched_m2.1_balance_beginning")?.result.ok).toBe(true);
    expect(run.form(FORM)?.missingInputs).toContain(STATEMENTS_KEY);
  });

  it("statements with the balance sheet and capital accounts ask nothing more (8865-F36)", () => {
    const run = evaluate(base.facts);
    expect(run.form(FORM)?.missingInputs).not.toContain(STATEMENTS_KEY);
  });
});
