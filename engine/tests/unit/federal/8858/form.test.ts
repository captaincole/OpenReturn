/*
 * Form 8858 on a whole return: who files, the copies, the categories and
 * their parts, the translations, the waits and the gaps, and that the form
 * changes no line of another form. The synthetic asne scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  type ForeignDisregardedEntityFactValue,
  type ForeignEntityParty,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form8858Copies } from "../../../../src/federal/8858/copies.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ENTITY_KEY, nordlys } from "../../../scenarios/synthetic/asne/facts.js";
import { asneScenario as base } from "../../../scenarios/synthetic/asne/index.js";

const FORM = "form-8858";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const entityRow = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts.find((fact) => fact.key === ENTITY_KEY)!,
  id: `f-${key}`,
  key,
  value,
});

/* The base facts with the entity replaced (undefined drops it), and extra facts. */
function factsWith(entity: unknown, extra: TaxFactRow[] = []): TaxFactRow[] {
  const others = base.facts.filter((fact) => fact.key !== ENTITY_KEY);
  return entity === undefined
    ? [...others, ...extra]
    : [...others, entityRow(ENTITY_KEY, entity), ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8858-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const line = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  return { result, files, line, isGap, missing: form?.missingInputs ?? [] };
}

const with8858 = (changes: Partial<ForeignDisregardedEntityFactValue>) =>
  evaluate(factsWith({ ...nordlys, ...changes }));

const cfcParty: ForeignEntityParty = {
  nameAndAddress: "Kartverk Holding GmbH, Zurich, Switzerland",
  referenceId: "KHGMBH01",
  countryOrganized: "Switzerland",
  functionalCurrency: "CHF",
};

describe("who files (irs-8858-inst-2025::sec::who-must-file::b01)", () => {
  it("an entity fact files the form", () => {
    expect(evaluate(base.facts).files).toBe(true);
  });

  it("no entity fact: the form does not file", () => {
    expect(evaluate(factsWith(undefined)).files).toBe(false);
  });

  it("the explicit decision wins over the fact", () => {
    const outcome = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8858", false),
    ]);
    expect(outcome.files).toBe(false);
  });

  it("filed by decision with no fact: every line is a gap, not blank", () => {
    const outcome = evaluate(factsWith(undefined), [
      ...base.decisions,
      decision("decisions.scope.must_file_8858", true),
    ]);
    expect(outcome.files).toBe(true);
    expect(outcome.isGap("0.line.1a_name_address_fde_fb")).toBe(true);
  });

  it("another person files it for the filer: the form does not file", () => {
    expect(with8858({ anotherPersonFiles: true }).files).toBe(false);
  });

  it("a malformed fact files the form with its lines a gap", () => {
    const outcome = evaluate(factsWith({ nameAndAddress: "X" }));
    expect(outcome.files).toBe(true);
    expect(outcome.isGap("1.sched_c.1_col_us_dollars")).toBe(true);
  });
});

describe("no second count: the form sends nothing to another form", () => {
  it("every line of every other form is the same without the entity fact", () => {
    const withForm = evaluate(base.facts).result;
    const without = evaluate(factsWith(undefined)).result;
    for (const [formId, form] of without.forms) {
      if (formId === FORM) continue;
      const other = withForm.forms.get(formId)!;
      expect(other.mustFile).toEqual(form.mustFile);
      expect(other.fields.map((field) => field.result)).toEqual(
        form.fields.map((field) => field.result),
      );
    }
  });
});

describe("copies (initial-form-or-final-form-8858::b01; who-must-file::b05)", () => {
  const fact = (slug: string, value: ForeignDisregardedEntityFactValue) => ({
    key: `foreign_disregarded_entity.${slug}`,
    slug,
    value,
  });

  it("one copy per entity, in the order recorded", () => {
    const copies = form8858Copies([fact("a", nordlys), fact("b", { ...nordlys, unit: "branch" })]);
    expect(copies.map((copy) => copy.slug)).toEqual(["a", "b"]);
  });

  it("formed and disposed of in the year: two copies, one box each", () => {
    const both = { ...nordlys, formedOrAcquiredThisYear: true, terminatedOrDisposedThisYear: true };
    expect(form8858Copies([fact("a", both)]).map((copy) => copy.event)).toEqual([
      "initial",
      "final",
    ]);
  });

  it("the Initial box", () => {
    expect(
      with8858({ formedOrAcquiredThisYear: true }).line("0.header.check_initial_form_8858"),
    ).toBe(true);
  });
});

describe("Schedule C translation (schedule-c-income-statement::b01)", () => {
  it("U.S. GAAP translation: the box is blank and the stated dollars print", () => {
    const outcome = with8858({
      incomeStatement: {
        functionalCurrency: { grossReceipts: 1000000, deductions: 400000 },
        translation: "gaap",
        usDollars: { grossReceipts: 96000, deductions: 38500 },
      },
    });
    expect(outcome.line("1.sched_c.average_exchange_rate_box")).toBeUndefined();
    expect(outcome.line("1.sched_c.1_col_us_dollars")).toBe(96000);
    expect(outcome.line("1.sched_c.14_col_us_dollars")).toBe(57500);
  });

  it("U.S. GAAP translation with no dollars stated: the copy waits", () => {
    const outcome = with8858({
      incomeStatement: { functionalCurrency: { grossReceipts: 1000 }, translation: "gaap" },
    });
    expect(outcome.missing).toContain(ENTITY_KEY);
    expect(outcome.line("1.sched_c.1_col_us_dollars")).toBeUndefined();
  });

  it("a currency outside the engine's list: the dollar column, line 7 and line 8 are gaps", () => {
    const outcome = with8858({ functionalCurrency: "ISK" });
    expect(outcome.isGap("1.sched_c.1_col_us_dollars")).toBe(true);
    expect(outcome.isGap("3.sched_h.7_earnings_profits_us_dollars")).toBe(true);
    expect(outcome.isGap("3.sched_h.8_exchange_rate_line_7")).toBe(true);
    expect(outcome.line("1.sched_c.1_col_functional_currency")).toBe(1558800);
  });
});

describe("an entity whose functional currency is the dollar", () => {
  const dollars = with8858({ functionalCurrency: "USD", section987: undefined });

  it("only the dollar column of Schedule C prints", () => {
    expect(dollars.line("1.sched_c.1_col_functional_currency")).toBeUndefined();
    expect(dollars.line("1.sched_c.1_col_us_dollars")).toBe(1558800);
    expect(dollars.line("1.sched_c.average_exchange_rate_box")).toBeUndefined();
  });

  it("no Schedule C-1, and Schedule H line 7 is line 6 with no rate", () => {
    expect(dollars.line("1.sched_c1.5_no")).toBeUndefined();
    expect(dollars.missing).toEqual([]);
    expect(dollars.line("3.sched_h.7_earnings_profits_us_dollars")).toBe(722244);
    expect(dollars.line("3.sched_h.8_exchange_rate_line_7")).toBeUndefined();
  });
});

describe("DASTM (schedule-h-current-earnings-and::b01; line-7::b01)", () => {
  const outcome = with8858({
    functionalCurrency: "USD",
    usesDastm: true,
    section987: undefined,
    incomeStatement: {
      functionalCurrency: { grossReceipts: 9000000, deductions: 6000000 },
      translation: "gaap",
      usDollars: { grossReceipts: 90000, deductions: 60000 },
    },
    earnings: { booksInUsGaap: false, dastmGainLoss: -1500 },
  });

  it("line 1 is Schedule C line 14 in dollars, line 5 the DASTM loss, line 7 line 6", () => {
    expect(outcome.line("3.sched_h.1_net_income_loss_foreign_books")).toBe(30000);
    expect(outcome.line("3.sched_h.5_dastm_gain_loss")).toBe(-1500);
    expect(outcome.line("3.sched_h.7_earnings_profits_us_dollars")).toBe(30000 - 1500);
    expect(outcome.line("1.sched_c.1_col_functional_currency")).toBe(9000000);
  });

  const eurCfcOwner = (form5471Category: 4 | 5) => ({
    kind: "cfc" as const,
    party: { ...cfcParty, functionalCurrency: "EUR" },
    accountingPeriod: { begin: "2025-01-01", end: "2025-12-31" },
    form5471Category,
  });
  const noBaseErosion = {
    ...nordlys.otherInformation!,
    baseErosionReceived: { any: false },
    baseErosionPaid: { any: false },
    intracompanyTransactions: false,
  };

  it("an FDE of a euro CFC on DASTM figures in euros and line 7 translates them (26 CFR 1.985-1(b)(2)(ii)(B)(1))", () => {
    const euroDastm = with8858({
      functionalCurrency: "EUR",
      usesDastm: true,
      section987: undefined,
      taxOwner: eurCfcOwner(4),
      incomeStatement: {
        functionalCurrency: { grossReceipts: 9000000, deductions: 6000000 },
        translation: "gaap",
        usDollars: { grossReceipts: 90000, deductions: 60000 },
      },
      otherInformation: noBaseErosion,
      earnings: {
        booksInUsGaap: false,
        dastmIncomeInFunctionalCurrency: 100000,
        dastmGainLoss: -1500,
      },
    });
    expect(euroDastm.missing).toEqual([]);
    expect(euroDastm.line("1.sched_c.1_col_functional_currency")).toBe(9000000);
    expect(euroDastm.line("1.sched_c.14_col_us_dollars")).toBe(30000);
    expect(euroDastm.line("3.sched_h.1_net_income_loss_foreign_books")).toBe(100000);
    expect(euroDastm.line("3.sched_h.5_dastm_gain_loss")).toBe(-1500);
    expect(euroDastm.line("3.sched_h.6_combine_lines_4_and_5")).toBe(98500);
    // EUR 98,500 / 0.8862 (the 2025 H.10 business-day average) = 111,148.72 -> 111,149.
    expect(euroDastm.line("3.sched_h.8_exchange_rate_line_7")).toBe("0.8862");
    expect(euroDastm.line("3.sched_h.7_earnings_profits_us_dollars")).toBe(111149);
  });

  it("without the euro GAAP income, Schedule H line 1 waits", () => {
    const waiting = with8858({
      functionalCurrency: "EUR",
      usesDastm: true,
      section987: undefined,
      taxOwner: eurCfcOwner(4),
      otherInformation: noBaseErosion,
      earnings: { booksInUsGaap: false, dastmGainLoss: -1500 },
    });
    expect(waiting.missing).toContain(ENTITY_KEY);
  });

  it("line 1j other than the CFC's currency, or a non-dollar DASTM under another owner, is a named gap", () => {
    const usdUnderEuroCfc = with8858({
      functionalCurrency: "USD",
      usesDastm: true,
      section987: undefined,
      taxOwner: eurCfcOwner(5),
      incomeStatement: undefined,
      otherInformation: noBaseErosion,
      earnings: { booksInUsGaap: false, dastmGainLoss: -500 },
    });
    expect(usdUnderEuroCfc.missing).toEqual([]);
    for (const id of [
      "3.sched_h.1_net_income_loss_foreign_books",
      "3.sched_h.7_earnings_profits_us_dollars",
      "3.sched_h.8_exchange_rate_line_7",
    ]) {
      expect(usdUnderEuroCfc.isGap(id)).toBe(true);
    }
    const euroUnderFiler = with8858({
      functionalCurrency: "EUR",
      usesDastm: true,
      section987: undefined,
      earnings: { booksInUsGaap: false, dastmIncomeInFunctionalCurrency: 100000 },
    });
    expect(euroUnderFiler.isGap("3.sched_h.7_earnings_profits_us_dollars")).toBe(true);
  });
});

describe("Schedule H line 1 from the foreign books (lines-2-and-3::b01)", () => {
  it("books not kept under U.S. GAAP: line 1 is the stated net income", () => {
    const outcome = with8858({
      earnings: { booksInUsGaap: false, netIncomePerForeignBooks: 519600 },
    });
    expect(outcome.line("3.sched_h.1_net_income_loss_foreign_books")).toBe(519600);
    // 519,600 / 10.3852 = 50,032.74 -> 50,033.
    expect(outcome.line("3.sched_h.7_earnings_profits_us_dollars")).toBe(50033);
  });

  it("no foreign books amount: the copy waits", () => {
    const outcome = with8858({ earnings: { booksInUsGaap: false } });
    expect(outcome.missing).toContain(ENTITY_KEY);
  });
});

describe("Schedule G", () => {
  it("line 3 is asked when the election was made during the entity's period (face-page-2::b03; 26 CFR 301.7701-3(c)(1)(iii))", () => {
    const waiting = with8858({ effectiveAsFdeOn: "2025-02-01" });
    expect(waiting.missing).toContain(ENTITY_KEY);
    const answered = with8858({
      effectiveAsFdeOn: "2025-02-01",
      otherInformation: { ...nordlys.otherInformation!, lossClaimedOnElection: false },
    });
    expect(answered.line("1.sched_g.3_no")).toBe(true);

    // Retroactive 2024 effective date, but Form 8832 election made in 2025: line 3 IS asked.
    const retroactive = with8858({
      effectiveAsFdeOn: "2024-11-15",
      electionMadeOn: "2025-01-10",
    });
    expect(retroactive.missing).toContain(ENTITY_KEY);
    const retroactiveAnswered = with8858({
      effectiveAsFdeOn: "2024-11-15",
      electionMadeOn: "2025-01-10",
      otherInformation: { ...nordlys.otherInformation!, lossClaimedOnElection: true },
    });
    expect(retroactiveAnswered.line("1.sched_g.3_yes")).toBe(true);

    // Prospective 2025 effective date, but election made in 2024: line 3 is NOT asked.
    const prospective = with8858({
      effectiveAsFdeOn: "2025-01-01",
      electionMadeOn: "2024-11-15",
      otherInformation: { ...nordlys.otherInformation!, lossClaimedOnElection: true },
    });
    expect(prospective.missing).toEqual([]);
    expect(prospective.line("1.sched_g.3_yes")).toBeUndefined();

    // Fiscal-year CFC tax owner (2024-07-01 to 2025-06-30): 2024-10-01 is in period, 2025-09-01 is not.
    const fiscalOwner = {
      kind: "cfc" as const,
      party: cfcParty,
      accountingPeriod: { begin: "2024-07-01", end: "2025-06-30" },
      form5471Category: 4 as const,
    };
    const cfcOtherInfo = {
      ...nordlys.otherInformation!,
      baseErosionReceived: { any: false },
      baseErosionPaid: { any: false },
      intracompanyTransactions: false,
    };
    expect(
      with8858({
        taxOwner: fiscalOwner,
        effectiveAsFdeOn: "2024-10-01",
        otherInformation: cfcOtherInfo,
      }).missing,
    ).toContain(ENTITY_KEY);
    expect(
      with8858({
        taxOwner: fiscalOwner,
        effectiveAsFdeOn: "2024-10-01",
        otherInformation: { ...cfcOtherInfo, lossClaimedOnElection: false },
      }).line("1.sched_g.3_no"),
    ).toBe(true);
    const afterFiscal = with8858({
      taxOwner: fiscalOwner,
      effectiveAsFdeOn: "2025-09-01",
      otherInformation: { ...cfcOtherInfo, lossClaimedOnElection: true },
    });
    expect(afterFiscal.missing).toEqual([]);
    expect(afterFiscal.line("1.sched_g.3_yes")).toBeUndefined();
  });

  it("lines 7 to 13 stay blank for an individual who owns the entity directly", () => {
    const outcome = evaluate(base.facts);
    for (const id of [
      "2.sched_g.7a_no",
      "2.sched_g.9_no",
      "2.sched_g.10a_no",
      "2.sched_g.13a_no",
    ]) {
      expect(outcome.line(id)).toBeUndefined();
    }
  });

  it("line 14 Yes prints the amounts of each tax", () => {
    const outcome = with8858({
      otherInformation: {
        ...nordlys.otherInformation!,
        topUpTax: { paid: true, qualifiedDomesticMinimum: 1200.4 },
      },
    });
    expect(outcome.line("2.sched_g.14a_yes")).toBe(true);
    expect(outcome.line("2.sched_g.14b2_qdmtt_tax")).toBe(1200);
    expect(outcome.line("2.sched_g.14b1_iir_tax")).toBeUndefined();
  });

  it("no Schedule G answers: the copy waits", () => {
    expect(with8858({ otherInformation: undefined }).missing).toContain(ENTITY_KEY);
  });
});

describe("Schedule I (schedule-i-transferred-loss-amount::b01)", () => {
  it("an individual completes none of it", () => {
    const outcome = evaluate(base.facts);
    expect(outcome.line("3.sched_i.1_no")).toBeUndefined();
    expect(outcome.line("3.sched_i.4_transferred_loss_amount")).toBeUndefined();
  });
});

describe("a CFC tax owner (category 3)", () => {
  const cfc = (form5471Category: 4 | 5, period = { begin: "2025-01-01", end: "2025-12-31" }) =>
    with8858({
      taxOwner: { kind: "cfc", party: cfcParty, accountingPeriod: period, form5471Category },
      section987: { remittances: 0, changedMethod: false },
      otherInformation: {
        ...nordlys.otherInformation!,
        baseErosionReceived: { any: true, payments: 5000, taxBenefit: 0 },
        baseErosionPaid: { any: false },
        intracompanyTransactions: false,
      },
    });

  it("checks the CFC box, fills line 3 and answers lines 7 to 9", () => {
    const outcome = cfc(4);
    expect(outcome.line("0.header.check_fde_of_cfc")).toBe(true);
    expect(outcome.line("0.header.check_fde_of_us_person")).toBeUndefined();
    expect(outcome.line("0.line.3a_tax_owner_name_address")).toBe(cfcParty.nameAndAddress);
    expect(outcome.line("0.line.3b_annual_accounting_period")).toBe("01/01/2025 to 12/31/2025");
    expect(outcome.line("0.line.3e_functional_currency")).toBe("CHF");
    expect(outcome.line("2.sched_g.7a_yes")).toBe(true);
    expect(outcome.line("2.sched_g.7b_base_erosion_payments")).toBe(5000);
    expect(outcome.line("2.sched_g.8a_no")).toBe(true);
    expect(outcome.line("2.sched_g.9_no")).toBe(true);
    expect(outcome.line("1.sched_c1.5_no")).toBe(true);
  });

  it("a category 5 filer of Form 5471 completes page 1 and Schedules G, H and J only", () => {
    const outcome = cfc(5);
    expect(outcome.line("1.sched_c.1_col_functional_currency")).toBeUndefined();
    expect(outcome.line("1.sched_f.1_col_a")).toBeUndefined();
    expect(outcome.line("1.sched_c1.5_no")).toBeUndefined();
    expect(outcome.line("3.sched_h.4_current_earnings_and_profits")).toBe(722244);
    // 160,000 / 10.3852 = 15,407 + 4,195 / 5.5891 = 751 -> 16,158.
    expect(outcome.line("3.sched_j.total_col_e")).toBe(16158);
  });

  it("a fiscal-year accounting period covered by H.10 translates at that period's average rate", () => {
    const outcome = cfc(4, { begin: "2024-12-01", end: "2025-11-30" });
    expect(outcome.line("0.header.period_beginning_month_day")).toBe("12/01");
    expect(outcome.line("3.sched_h.8_exchange_rate_line_7")).toBe("10.4802");
    expect(outcome.line("3.sched_h.7_earnings_profits_us_dollars")).toBe(68915);
    expect(outcome.line("3.sched_j.row_1_col_d")).toBe("10.4802");
  });

  it("an accounting period outside H.10 coverage: the translated lines are gaps", () => {
    const outcome = cfc(4, { begin: "2026-01-01", end: "2026-12-31" });
    expect(outcome.isGap("3.sched_h.7_earnings_profits_us_dollars")).toBe(true);
    expect(outcome.isGap("3.sched_j.row_1_col_e")).toBe(true);
  });

  it("non-filer tax owner with neither U.S. identifying number nor reference ID waits on line 3c (line-3b::b01)", () => {
    const noIdParty: ForeignEntityParty = {
      nameAndAddress: cfcParty.nameAndAddress,
      countryOrganized: cfcParty.countryOrganized,
      functionalCurrency: cfcParty.functionalCurrency,
    };
    const outcome = with8858({
      taxOwner: {
        kind: "cfc",
        party: noIdParty,
        accountingPeriod: { begin: "2025-01-01", end: "2025-12-31" },
        form5471Category: 4,
      },
      otherInformation: {
        ...nordlys.otherInformation!,
        baseErosionReceived: { any: false },
        baseErosionPaid: { any: false },
        intracompanyTransactions: false,
      },
    });
    expect(outcome.missing).toContain(ENTITY_KEY);

    const withEin = with8858({
      taxOwner: {
        kind: "cfc",
        party: { ...noIdParty, usIdentifyingNumber: "98-0001234" },
        accountingPeriod: { begin: "2025-01-01", end: "2025-12-31" },
        form5471Category: 4,
      },
      otherInformation: {
        ...nordlys.otherInformation!,
        baseErosionReceived: { any: false },
        baseErosionPaid: { any: false },
        intracompanyTransactions: false,
      },
    });
    expect(withEin.missing).toEqual([]);
  });
});

describe("a partner who recognizes the section 987 gain (category 5, who-must-file::b04)", () => {
  const outcome = with8858({
    taxOwner: {
      kind: "partnership",
      party: { ...cfcParty, functionalCurrency: "USD", countryOrganized: "United States" },
      accountingPeriod: { begin: "2025-01-01", end: "2025-12-31" },
    },
  });

  it("checks the U.S. person box and completes page 1 and Schedule C-1 only", () => {
    expect(outcome.line("0.header.check_fde_of_us_person")).toBe(true);
    expect(outcome.line("1.sched_c1.2_col_b")).toBe(320);
    expect(outcome.line("1.sched_c.1_col_us_dollars")).toBeUndefined();
    expect(outcome.line("1.sched_g.1_no")).toBeUndefined();
    expect(outcome.line("3.sched_h.7_earnings_profits_us_dollars")).toBeUndefined();
  });
});

describe("tiers of FDEs (category 2) and an FB", () => {
  it("line 4 names the FDE above; line 3 stays blank", () => {
    const outcome = with8858({
      directOwner: {
        ...cfcParty,
        nameAndAddress: "Nordlys Holding AS, Bergen, Norway",
        functionalCurrency: "NOK",
      },
    });
    expect(outcome.line("0.line.4a_direct_owner_name_address")).toBe(
      "Nordlys Holding AS, Bergen, Norway",
    );
    expect(outcome.line("0.line.4d_functional_currency")).toBe("NOK");
    expect(outcome.line("0.line.3a_tax_owner_name_address")).toBeUndefined();
  });

  it("an FB checks its box and leaves the FDE's lines 1c and 1e blank", () => {
    const outcome = with8858({ unit: "branch" });
    expect(outcome.line("0.header.check_fb_of_us_person")).toBe(true);
    expect(outcome.line("0.line.1c_country_entity_type")).toBeUndefined();
    expect(outcome.line("0.line.1e_effective_date_as_fde")).toBeUndefined();
  });

  it("no EIN and no reference ID number: the copy waits (identifying-numbers::b02)", () => {
    expect(with8858({ ein: undefined, referenceId: undefined }).missing).toContain(ENTITY_KEY);
  });
});
