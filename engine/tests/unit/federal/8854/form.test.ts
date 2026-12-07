/*
 * Form 8854 on a whole return: who files, what it waits for, the covered and
 * not-covered branches, the gaps, and Form 1040 line 9. The synthetic garen
 * (initial statement) and ishara (annual statement) scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  EXPATRIATION_ANNUAL_KEY,
  EXPATRIATION_BALANCE_SHEET_KEY,
  EXPATRIATION_EXCEPTED_ITEMS_KEY,
  EXPATRIATION_GENERAL_KEY,
  EXPATRIATION_TESTS_KEY,
  RETURN_PREPARER_KEY,
  isExpatriationPropertyFactKey,
  makeExpatriationPropertyFactKey,
  type ExpatriationAnnualValue,
  type ExpatriationExceptedItemsValue,
  type ExpatriationGeneralValue,
  type ExpatriationPropertyValue,
  type ExpatriationTestsValue,
  type ReturnPreparerFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { garenScenario as garen } from "../../../scenarios/synthetic/garen/index.js";
import { isharaScenario as ishara } from "../../../scenarios/synthetic/ishara/index.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";
import type { Scenario } from "../../../types.js";

const MUST_FILE = "decisions.scope.must_file_8854";

/* An engine gap: unsupported(reason), not a blank line. */
const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8854-test", taxYear: 2025 },
    facts,
    decisions,
    authEmail: null,
  });
  const files = () => {
    const form = result.forms.get("form-8854");
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-8854", id);
  const gap = (id: string) => isGap(field("form-8854", id));
  const missing = result.forms.get("form-8854")?.missingInputs ?? [];
  return { files, field, value, line, gap, missing };
}

const valueOf = <T>(base: Scenario, key: string) =>
  base.facts.find((fact) => fact.key === key)!.value as T;

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(base: Scenario, changes: Record<string, unknown>, extra: TaxFactRow[] = []) {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const withoutDecision = (base: Scenario) =>
  base.decisions.filter((decision) => decision.decisionKey !== MUST_FILE);

const property = (slug: string, value: ExpatriationPropertyValue): TaxFactRow => ({
  ...garen.facts[0]!,
  id: `f-${slug}`,
  category: "foreign",
  key: makeExpatriationPropertyFactKey(slug),
  value,
});

const garenGeneral = valueOf<ExpatriationGeneralValue>(garen, EXPATRIATION_GENERAL_KEY);
const garenTests = valueOf<ExpatriationTestsValue>(garen, EXPATRIATION_TESTS_KEY);
const isharaAnnual = valueOf<ExpatriationAnnualValue>(ishara, EXPATRIATION_ANNUAL_KEY);
const garenItems = valueOf<ExpatriationExceptedItemsValue>(garen, EXPATRIATION_EXCEPTED_ITEMS_KEY);
const noProperties = (base: Scenario) =>
  Object.fromEntries(
    base.facts
      .filter((fact) => isExpatriationPropertyFactKey(fact.key))
      .map((fact) => [fact.key, undefined]),
  );

describe("who files Form 8854 (irs-8854-inst-2025::sec::who-must-file::b01)", () => {
  it("files the initial statement for an expatriation date in 2025, with no decision", () => {
    const result = evaluate(garen.facts, withoutDecision(garen));
    expect(result.files()).toBe(true);
    expect(result.line("0.part1.4_initial_statement")).toBe(true);
    expect(result.line("0.part1.4_annual_statement")).toBeUndefined();
  });

  it("files the annual statement for an earlier expatriate who deferred tax, with no decision", () => {
    const result = evaluate(ishara.facts, withoutDecision(ishara));
    expect(result.files()).toBe(true);
    expect(result.line("0.part1.4_annual_statement")).toBe(true);
  });

  it("files no annual statement when nothing is deferred and no item is left", () => {
    const annual = {
      ...isharaAnnual,
      deferredProperties: [],
      hasEligibleDeferredCompensation: false,
      isNongrantorTrustBeneficiary: false,
    };
    const result = evaluate(
      factsWith(ishara, { [EXPATRIATION_ANNUAL_KEY]: annual }),
      withoutDecision(ishara),
    );
    expect(result.files()).toBe(false);
  });

  it("follows an explicit decision of false", () => {
    const decisions = [
      ...withoutDecision(garen),
      {
        ...garen.decisions.find((decision) => decision.decisionKey === MUST_FILE)!,
        decision: false,
      },
    ];
    expect(evaluate(garen.facts, decisions).files()).toBe(false);
  });

  it("with no expatriation fact, files nothing and changes no line of the return", () => {
    const base = evaluate(wren.facts, wren.decisions);
    expect(base.files()).toBe(false);
    expect(base.value("form-1040", "line.9")).toBe(47500);
  });
});

describe("what the form waits for", () => {
  it("lists Part I's answers when the decision files it without them", () => {
    const result = evaluate(
      factsWith(garen, { [EXPATRIATION_GENERAL_KEY]: undefined }),
      garen.decisions,
    );
    expect(result.missing).toEqual([EXPATRIATION_GENERAL_KEY]);
    expect(result.line("0.header.name")).toBeUndefined();
  });

  it("lists Section A and the balance sheet, and Section C waits", () => {
    const result = evaluate(
      factsWith(garen, {
        [EXPATRIATION_TESTS_KEY]: undefined,
        [EXPATRIATION_BALANCE_SHEET_KEY]: undefined,
      }),
      garen.decisions,
    );
    expect(result.missing).toEqual([EXPATRIATION_TESTS_KEY, EXPATRIATION_BALANCE_SHEET_KEY]);
    expect(result.line("2.part2_secc.2_row1_gain_loss_col_d")).toBeUndefined();
    expect(result.value("form-1040", "line.9")).toBe(410000);
  });

  it("lists Section C line 1 for a covered expatriate", () => {
    const result = evaluate(
      factsWith(garen, { [EXPATRIATION_EXCEPTED_ITEMS_KEY]: undefined }),
      garen.decisions,
    );
    expect(result.missing).toEqual([EXPATRIATION_EXCEPTED_ITEMS_KEY]);
    expect(result.line("2.part2_secc.1a_eligible_deferred_comp_yes")).toBeUndefined();
  });

  it("lists Part III's answers for an annual filer", () => {
    const result = evaluate(
      factsWith(ishara, { [EXPATRIATION_ANNUAL_KEY]: undefined }),
      ishara.decisions,
    );
    expect(result.missing).toEqual([EXPATRIATION_ANNUAL_KEY]);
  });

  // 8854-F1: dualCitizenAtBirth = true without residentNotMoreThan10Of15Years waits on line 5.
  it("lists Section A when line 4 is Yes and line 5 is omitted, and Sections C–D wait", () => {
    const omittedLine5 = { ...garenTests, dualCitizenAtBirth: true };
    const result = evaluate(
      factsWith(garen, { [EXPATRIATION_TESTS_KEY]: omittedLine5 }),
      garen.decisions,
    );
    expect(result.missing).toEqual([EXPATRIATION_TESTS_KEY]);
    expect(result.line("0.part2_seca.5_us_resident_10_of_15_yes")).toBeUndefined();
    expect(result.line("0.part2_seca.5_us_resident_10_of_15_no")).toBeUndefined();
    expect(result.line("2.part2_secc.2_row1_gain_loss_col_d")).toBeUndefined();
    expect(result.line("3.part2_secd.1_elect_defer_tax_no")).toBeUndefined();
    expect(result.value("form-1040", "line.9")).toBe(410000);
  });

  it("still lists Section A when line 4 is Yes, line 5 is omitted, and thresholds are not met", () => {
    const omittedLine5 = {
      ...garenTests,
      taxLiabilities: [0, 0, 0, 0, 0] as [number, number, number, number, number],
      dualCitizenAtBirth: true,
    };
    const lowBalanceSheet = { assets: { cash: { fmv: 100000, basis: 100000 } } };
    const result = evaluate(
      factsWith(garen, {
        [EXPATRIATION_TESTS_KEY]: omittedLine5,
        [EXPATRIATION_BALANCE_SHEET_KEY]: lowBalanceSheet,
      }),
      garen.decisions,
    );
    expect(result.missing).toEqual([EXPATRIATION_TESTS_KEY]);
  });
});

describe("a person who is not a covered expatriate", () => {
  // A dual citizen at birth with Yes on lines 4 and 5 is excepted from the net worth test (who-must-file::b06).
  const tests = { ...garenTests, dualCitizenAtBirth: true, residentNotMoreThan10Of15Years: true };
  const result = evaluate(factsWith(garen, { [EXPATRIATION_TESTS_KEY]: tests }), garen.decisions);

  it("completes Sections A and B, with line 5 answered after a Yes on line 4", () => {
    expect(result.line("0.part2_seca.2_net_worth")).toBe(4179000);
    expect(result.line("0.part2_seca.5_us_resident_10_of_15_yes")).toBe(true);
  });

  it("leaves Sections C and D blank and has no gap on Form 1040 line 9", () => {
    expect(result.line("2.part2_secc.1a_eligible_deferred_comp_yes")).toBeUndefined();
    expect(result.line("2.part2_secc.3_total_gain_loss_col_d")).toBeUndefined();
    expect(result.line("3.part2_secd.1_elect_defer_tax_no")).toBeUndefined();
    expect(result.value("form-1040", "line.9")).toBe(410000);
  });
});

describe("a covered expatriate", () => {
  it("garen: line 5 is blank after No on line 4, and Form 1040 line 9 is a gap", () => {
    const result = evaluate(garen.facts, garen.decisions);
    expect(result.line("0.part2_seca.5_us_resident_10_of_15_yes")).toBeUndefined();
    expect(result.line("0.part2_seca.5_us_resident_10_of_15_no")).toBeUndefined();
    expect(isGap(result.field("form-1040", "line.9"))).toBe(true);
    expect(result.line("3.part2_secd.1_elect_defer_tax_no")).toBe(true);
  });

  it("with only a specified tax deferred account and no property, still has the line 9 gap", () => {
    const result = evaluate(factsWith(garen, noProperties(garen)), garen.decisions);
    expect(result.gap("2.part2_secc.3_total_gain_loss_col_d")).toBe(true);
    expect(isGap(result.field("form-1040", "line.9"))).toBe(true);
  });

  // taxation-under-section-877a::b01: the deemed sale "applies to most types of property interests".
  it("with no property row while the balance sheet lists property, Section C line 2 and line 9 are gaps", () => {
    const items = {
      ...garenItems,
      specifiedTaxDeferredAccount: false,
      electsTrustValueTreatment: false,
    };
    const result = evaluate(
      factsWith(garen, { ...noProperties(garen), [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items }),
      garen.decisions,
    );
    expect(result.gap("2.part2_secc.2_row1_description_col_a")).toBe(true);
    expect(result.gap("2.part2_secc.3_total_gain_loss_col_d")).toBe(true);
    expect(isGap(result.field("form-1040", "line.9"))).toBe(true);
  });

  it("with no property row and only pensions, deferred compensation and trust interests, has no gap", () => {
    const items = {
      ...garenItems,
      specifiedTaxDeferredAccount: false,
      electsTrustValueTreatment: false,
    };
    const balanceSheet = {
      assets: {
        pensions: { fmv: 1800000, basis: 0 },
        deferredCompensation: { fmv: 400000, basis: 0 },
        trustBeneficialInterests: { fmv: 300000 },
      },
    };
    const facts = factsWith(garen, {
      ...noProperties(garen),
      [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items,
      [EXPATRIATION_BALANCE_SHEET_KEY]: balanceSheet,
    });
    const result = evaluate(facts, garen.decisions);
    expect(result.line("2.part2_secc.2_row1_description_col_a")).toBeUndefined();
    expect(result.value("form-1040", "line.9")).toBe(410000);
  });

  // line-1d::b02, b03: the election treats the whole trust interest as received.
  it("with the section 877A(f)(4)(B) trust election and gains under the exclusion, line 9 is a gap", () => {
    const items = { ...garenItems, specifiedTaxDeferredAccount: false };
    const facts = factsWith(
      garen,
      { ...noProperties(garen), [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items },
      [
        property("small", {
          description: "Shares",
          fmv: 400000,
          basis: 100000,
          reportedOn: "form_8949",
        }),
      ],
    );
    const result = evaluate(facts, garen.decisions);
    expect(result.line("2.part2_secc.2_row1_gain_after_exclusion_col_e")).toBe(0);
    expect(result.line("2.part2_secc.1d_877a_f_4_b_election")).toBe(true);
    expect(isGap(result.field("form-1040", "line.9"))).toBe(true);
  });

  it("with gains under the exclusion and no included item, has no line 9 gap", () => {
    const items = {
      ...garenItems,
      specifiedTaxDeferredAccount: false,
      electsTrustValueTreatment: false,
    };
    const facts = factsWith(
      garen,
      { ...noProperties(garen), [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items },
      [
        property("small", {
          description: "Shares",
          fmv: 500000,
          basis: 100000,
          reportedOn: "form_8949",
        }),
      ],
    );
    const result = evaluate(facts, garen.decisions);
    expect(result.line("2.part2_secc.2_row1_gain_after_exclusion_col_e")).toBe(0);
    expect(result.value("form-1040", "line.9")).toBe(410000);
  });

  it("electing to defer: line 1 Yes, lines 2 to 5 and the row's column (g) are gaps, other rows blank", () => {
    const deferred = {
      ...valueOf<ExpatriationPropertyValue>(
        garen,
        makeExpatriationPropertyFactKey("lakeway-stock"),
      ),
      defersTax: true,
    };
    const result = evaluate(
      factsWith(garen, { [makeExpatriationPropertyFactKey("lakeway-stock")]: deferred }),
      garen.decisions,
    );
    expect(result.line("3.part2_secd.1_elect_defer_tax_yes")).toBe(true);
    for (const id of [
      "2_total_tax_absent_deferral",
      "3_tax_without_877a_a_amounts",
      "4_tax_eligible_for_deferral",
      "5_tax_deferred_part2_sec_c",
    ]) {
      expect(result.gap(`3.part2_secd.${id}`)).toBe(true);
    }
    expect(result.gap("2.part2_secc.2_row1_tax_deferred_col_g")).toBe(true);
    expect(result.gap("2.part2_secc.4_total_tax_deferred")).toBe(true);
    expect(result.line("2.part2_secc.2_row2_tax_deferred_col_g")).toBeUndefined();
  });

  it("with more than 7 properties, the rows and line 3 are gaps", () => {
    const eighth = property("eighth", {
      description: "Bonds",
      fmv: 10000,
      basis: 9000,
      reportedOn: "form_8949",
    });
    const result = evaluate(factsWith(garen, {}, [eighth]), garen.decisions);
    expect(result.gap("2.part2_secc.2_row1_description_col_a")).toBe(true);
    expect(result.gap("2.part2_secc.3_total_gain_loss_col_d")).toBe(true);
    expect(result.line("2.part2_secc.1a_eligible_deferred_comp_yes")).toBe(true);
  });

  it("a citizen by birth cannot make the (h)(2) election: Section C line 2 is a gap", () => {
    const general = { ...garenGeneral, becameCitizenBy: "birth" as const };
    const result = evaluate(
      factsWith(garen, { [EXPATRIATION_GENERAL_KEY]: general }),
      garen.decisions,
    );
    expect(result.gap("2.part2_secc.2_row5_basis_col_c")).toBe(true);
    expect(result.line("0.part1.7_citizen_by_birth")).toBe(true);
  });

  // 8854-F2: non-excepted pensions, deferred compensation, or trust interests trigger deemedSalesGap.
  it("with Section B trust interest and No on Section C line 1d (and no rows), Section C and line 9 are gaps", () => {
    const items: ExpatriationExceptedItemsValue = {
      eligibleDeferredCompensation: false,
      ineligibleDeferredCompensation: false,
      specifiedTaxDeferredAccount: false,
      nongrantorTrustBeneficiary: false,
    };
    const balanceSheet = { assets: { trustBeneficialInterests: { fmv: 2500000 } } };
    const facts = factsWith(garen, {
      ...noProperties(garen),
      [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items,
      [EXPATRIATION_BALANCE_SHEET_KEY]: balanceSheet,
    });
    const result = evaluate(facts, garen.decisions);
    expect(result.gap("2.part2_secc.2_row1_description_col_a")).toBe(true);
    expect(result.gap("2.part2_secc.3_total_gain_loss_col_d")).toBe(true);
    expect(isGap(result.field("form-1040", "line.9"))).toBe(true);
  });

  it("with Section B pensions/deferred comp and No on Section C lines 1a–1c (and no rows), Section C and line 9 are gaps", () => {
    const items: ExpatriationExceptedItemsValue = {
      eligibleDeferredCompensation: false,
      ineligibleDeferredCompensation: false,
      specifiedTaxDeferredAccount: false,
      nongrantorTrustBeneficiary: false,
    };
    const balanceSheet = { assets: { pensions: { fmv: 2500000, basis: 0 } } };
    const facts = factsWith(garen, {
      ...noProperties(garen),
      [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items,
      [EXPATRIATION_BALANCE_SHEET_KEY]: balanceSheet,
    });
    const result = evaluate(facts, garen.decisions);
    expect(result.gap("2.part2_secc.2_row1_description_col_a")).toBe(true);
    expect(isGap(result.field("form-1040", "line.9"))).toBe(true);
  });

  // 8854-F10: a U.S. citizen by birth does not receive the § 877A(h)(2) residency-date basis floor.
  it("a citizen by birth uses stated basis without fmvWhenFirstResident step-up", () => {
    const general = { ...garenGeneral, becameCitizenBy: "birth" as const };
    const items = {
      ...garenItems,
      specifiedTaxDeferredAccount: false,
      electsTrustValueTreatment: false,
    };
    const facts = factsWith(
      garen,
      {
        ...noProperties(garen),
        [EXPATRIATION_GENERAL_KEY]: general,
        [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items,
      },
      [
        property("stock", {
          description: "Stock",
          fmv: 1500000,
          basis: 100000,
          fmvWhenFirstResident: 400000,
          reportedOn: "form_8949",
        }),
      ],
    );
    const result = evaluate(facts, garen.decisions);
    expect(result.line("2.part2_secc.2_row1_basis_col_c")).toBe(100000);
    expect(result.line("2.part2_secc.2_row1_gain_loss_col_d")).toBe(1400000);
    expect(result.line("2.part2_secc.2_row1_gain_after_exclusion_col_e")).toBe(510000);
  });

  // 8854-F11: column (f) accepts other schedules/forms or blank (e.g. cash).
  it("prints other reporting forms in column (f) and leaves omitted or blank values empty", () => {
    const items = {
      ...garenItems,
      specifiedTaxDeferredAccount: false,
      electsTrustValueTreatment: false,
    };
    const facts = factsWith(
      garen,
      { ...noProperties(garen), [EXPATRIATION_EXCEPTED_ITEMS_KEY]: items },
      [
        property("cash", { description: "Cash", fmv: 10000, basis: 10000 }),
        property("futures", {
          description: "Section 1256 contracts",
          fmv: 50000,
          basis: 20000,
          reportedOn: "  Form 6781  ",
        }),
        property("blank-form", {
          description: "Bank deposit",
          fmv: 5000,
          basis: 5000,
          reportedOn: "   ",
        }),
        property("rental", {
          description: "Rental",
          fmv: 200000,
          basis: 150000,
          reportedOn: "form_4797",
        }),
      ],
    );
    const result = evaluate(facts, garen.decisions);
    expect(result.line("2.part2_secc.2_row1_form_or_schedule_col_f")).toBeUndefined();
    expect(result.line("2.part2_secc.2_row2_form_or_schedule_col_f")).toBe("Form 6781");
    expect(result.line("2.part2_secc.2_row3_form_or_schedule_col_f")).toBeUndefined();
    expect(result.line("2.part2_secc.2_row4_form_or_schedule_col_f")).toBe("Form 4797");
  });
});

// 8854-F20: Paid Preparer Use Only block populates from return_preparer.paid_preparer.
describe("Paid Preparer Use Only", () => {
  const preparerFact = (value: ReturnPreparerFactValue): TaxFactRow => ({
    ...garen.facts[0]!,
    id: "f-paid-preparer",
    category: "other",
    key: RETURN_PREPARER_KEY,
    value,
  });

  it("prints all seven paid preparer fields when return_preparer.paid_preparer is present", () => {
    const facts = factsWith(garen, {}, [
      preparerFact({
        name: "Nalishebo Phiri",
        ptin: "P00104010",
        firmName: "Phiri Tax Works LLC",
        firmEin: "123456789",
        firmAddress: "100 Congress Ave, Austin TX 78701",
        phone: "(512) 555-0199",
        selfEmployed: true,
      }),
    ]);
    const result = evaluate(facts, garen.decisions);
    expect(result.line("4.signing.preparer_self_employed")).toBe(true);
    expect(result.line("4.signing.preparer_name")).toBe("Nalishebo Phiri");
    expect(result.line("4.signing.preparer_ptin")).toBe("P00104010");
    expect(result.line("4.signing.firm_name")).toBe("Phiri Tax Works LLC");
    expect(result.line("4.signing.firm_ein")).toBe("12-3456789");
    expect(result.line("4.signing.firm_address")).toBe("100 Congress Ave, Austin TX 78701");
    expect(result.line("4.signing.firm_phone")).toBe("5125550199");
  });

  it("falls back to preparer name for firm name when firmName is omitted, and stays blank when absent", () => {
    const selfEmployed = evaluate(
      factsWith(garen, {}, [
        preparerFact({
          name: "Lorin Haddix",
          ptin: "P01234521",
          selfEmployed: false,
        }),
      ]),
      garen.decisions,
    );
    expect(selfEmployed.line("4.signing.preparer_self_employed")).toBeUndefined();
    expect(selfEmployed.line("4.signing.firm_name")).toBe("Lorin Haddix");
    expect(selfEmployed.line("4.signing.firm_ein")).toBeUndefined();
    expect(selfEmployed.line("4.signing.firm_phone")).toBeUndefined();

    const selfPrepared = evaluate(garen.facts, garen.decisions);
    expect(selfPrepared.line("4.signing.preparer_name")).toBeUndefined();
    expect(selfPrepared.line("4.signing.preparer_ptin")).toBeUndefined();
  });
});

describe("Part I", () => {
  it("names the spouse, with the spouse's number, when the spouse expatriated", () => {
    const general = { ...garenGeneral, person: "spouse" as const };
    const spouse = (key: string, value: string): TaxFactRow => ({
      ...garen.facts[0]!,
      id: `f-${key}`,
      category: "identity",
      key,
      value,
    });
    const facts = factsWith(garen, { [EXPATRIATION_GENERAL_KEY]: general }, [
      spouse("identity.spouse.name.first", "Moiraine"),
      spouse("identity.spouse.name.last", "Vasquelle"),
      spouse("identity.spouse.ssn", "400-00-8856"),
    ]);
    const result = evaluate(facts, garen.decisions);
    expect(result.line("0.header.name")).toBe("Moiraine Vasquelle");
    expect(result.line("0.header.identifying_number")).toBe("400008856");
  });

  it("an expatriation before June 17, 2008 is a gap on every line (general-instructions::b01)", () => {
    const general = { ...garenGeneral, expatriationDate: "2008-06-16" };
    const result = evaluate(
      factsWith(garen, { [EXPATRIATION_GENERAL_KEY]: general }),
      garen.decisions,
    );
    expect(result.gap("0.header.name")).toBe(true);
    expect(result.gap("0.part1.4_annual_statement")).toBe(true);
  });
});

describe("Part III", () => {
  it("prints the deferred property and the 401(k) distribution; No on line 3", () => {
    const result = evaluate(ishara.facts, ishara.decisions);
    expect(result.line("3.part3.1_row2_col_c_prior_tax_deferred")).toBe(52180);
    expect(result.line("4.part3.2_row1_withheld")).toBe(7200);
    expect(result.line("4.part3.3_nongrantor_trust_no")).toBe(true);
    expect(result.line("0.part1.5_treaty_resident_start_date")).toBe("07/01/2021");
  });

  it("leaves line 3 blank for a person who is not a beneficiary (line-3-4::b01, the exception)", () => {
    const annual = { ...isharaAnnual, isNongrantorTrustBeneficiary: false };
    const result = evaluate(
      factsWith(ishara, { [EXPATRIATION_ANNUAL_KEY]: annual }),
      ishara.decisions,
    );
    expect(result.line("4.part3.3_nongrantor_trust_no")).toBeUndefined();
    expect(result.line("4.part3.3_nongrantor_trust_yes")).toBeUndefined();
  });

  it("prints a disposition date, and more than 3 distributions is a gap", () => {
    const disposed = {
      ...isharaAnnual,
      deferredProperties: [
        { ...isharaAnnual.deferredProperties[0], dispositionDate: "2025-08-14" },
      ],
      nongrantorTrustDistributions: [1, 2, 3, 4].map((amount) => ({ amount })),
    };
    const result = evaluate(
      factsWith(ishara, { [EXPATRIATION_ANNUAL_KEY]: disposed }),
      ishara.decisions,
    );
    expect(result.gap("3.part3.1_row1_col_d_disposition_date")).toBe(true);
    const oneTrust = {
      ...disposed,
      nongrantorTrustDistributions: [{ amount: 18000, withheld: 5400 }],
    };
    const printed = evaluate(
      factsWith(ishara, { [EXPATRIATION_ANNUAL_KEY]: oneTrust }),
      ishara.decisions,
    );
    expect(printed.line("3.part3.1_row1_col_d_disposition_date")).toBe("08/14/2025");
    expect(printed.line("4.part3.3_nongrantor_trust_yes")).toBe(true);
    expect(printed.line("4.part3.3_row1_distribution")).toBe(18000);
  });
});
