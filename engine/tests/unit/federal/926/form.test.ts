/*
 * Form 926 on a whole return: who files, line 11 and Form 8838, the gaps,
 * the copies, the fields of the catalog, and that a return with no transfer
 * is unchanged. The synthetic couladin scenario is the base.
 */

import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isForeignCorporationTransferFactKey,
  isGainRecognitionAgreementFactKey,
  makeForeignCorporationTransferFactKey,
  type ForeignCorporationTransferFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  BLANK_FOR_AN_INDIVIDUAL,
  CONTENT_FIELDS,
  HEADER_FIELDS,
} from "../../../../src/federal/926/fields.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { couladinScenario as base } from "../../../scenarios/synthetic/couladin/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const isTransfer = (fact: TaxFactRow) => isForeignCorporationTransferFactKey(fact.key);
const isAgreement = (fact: TaxFactRow) => isGainRecognitionAgreementFactKey(fact.key);
const otherFacts = base.facts.filter((fact) => !isTransfer(fact) && !isAgreement(fact));
const baseAgreement = base.facts.find(isAgreement)!;
const template = base.facts.find(isTransfer)!;
const baseValue = template.value as ForeignCorporationTransferFactValue;

const transfer = (slug: string, value: Partial<ForeignCorporationTransferFactValue> = {}) => ({
  ...template,
  id: `f-${slug}`,
  key: makeForeignCorporationTransferFactKey(slug),
  value: { ...baseValue, ...value },
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-926-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-926") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-926") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const CASH = { transferDate: "2025-03-18", amount: 40000 };
const SMALL_CASH = { cash: CASH, property: [], intangibles: [], interestAfterPercent: 3 };

describe("Form 926 who files", () => {
  it("files for a reported transfer; not without one", () => {
    expect(evaluate(base.facts).files("form-926")).toBe(true);
    expect(evaluate(otherFacts).files("form-926")).toBe(false);
  });

  it("cash under $100,000 and under 10% after files nothing; over $100,000 in 12 months files", () => {
    expect(evaluate([...otherFacts, transfer("c", SMALL_CASH)]).files("form-926")).toBe(false);
    const total = { ...SMALL_CASH, cash: { ...CASH, twelveMonthTotal: 140000 } };
    expect(evaluate([...otherFacts, transfer("c", total)]).files("form-926")).toBe(true);
  });

  it("an explicit decision false wins; true with no transfer makes the content lines a gap", () => {
    const off = evaluate(base.facts, withDecision("decisions.scope.must_file_926", false));
    expect(off.files("form-926")).toBe(false);
    const on = evaluate(otherFacts, withDecision("decisions.scope.must_file_926", true));
    expect(on.files("form-926")).toBe(true);
    expect(on.field("0.part2.4_transferee_name")).toMatchObject(UNSUPPORTED);
    expect(on.value("0.header.name_of_transferor")).toBe("Couladin Varrowmere");
  });

  it("a spouse's transfer files on a joint return only", () => {
    const spouse = transfer("s", { owner: "spouse" });
    expect(evaluate([...otherFacts, spouse]).files("form-926")).toBe(false);
  });

  it("a joint transfer on a return that is not joint files with its content a gap", () => {
    const run = evaluate([...otherFacts, transfer("j", { owner: "joint" })]);
    expect(run.files("form-926")).toBe(true);
    expect(run.field("1.part3_section_b.total_col_e")).toMatchObject(UNSUPPORTED);
  });

  it("a transfer with an answer missing files, waits and is listed until it is answered", () => {
    const run = evaluate([...otherFacts, transfer("p", { interestAfterPercent: undefined })]);
    expect(run.files("form-926")).toBe(true);
    expect(run.pending).toContain(makeForeignCorporationTransferFactKey("p"));
    expect(run.value("1.part3_section_b.total_col_e")).toBeUndefined();
    expect(evaluate(base.facts).pending.filter((key) => key.startsWith("foreign_"))).toEqual([]);
  });

  it("an unmatched current-year or undated eligible GRA triggers Form 926 with a gap copy (926-F1)", () => {
    const currentYear = evaluate([...otherFacts, baseAgreement]);
    expect(currentYear.files("form-926")).toBe(true);
    expect(currentYear.value("0.header.name_of_transferor")).toBe("Couladin Varrowmere");
    expect(currentYear.field("0.part2.4_transferee_name")).toMatchObject(UNSUPPORTED);
    expect(currentYear.field("1.part3_section_b.11_gain_recognition_agreement_yes")).toMatchObject(
      UNSUPPORTED,
    );

    const filingInfo = resolveFilingInfo({
      facts: [...otherFacts, baseAgreement].map(({ key, value, category }) => ({
        key,
        value,
        category,
      })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    expect(filingInfo.form926Copies).toHaveLength(1);
    expect(filingInfo.form926Copies?.[0].gainRecognitionAgreementKeys).toEqual([baseAgreement.key]);
    expect(filingInfo.form926Copies?.[0].gap).toMatch(/foreign_corporation_transfer/);

    const undated = {
      ...baseAgreement,
      value: { ...(baseAgreement.value as Record<string, unknown>), transferDate: undefined },
    };
    expect(evaluate([...otherFacts, undated]).files("form-926")).toBe(true);

    const priorYear = {
      ...baseAgreement,
      value: { ...(baseAgreement.value as Record<string, unknown>), transferDate: "2023-05-01" },
    };
    expect(evaluate([...otherFacts, priorYear]).files("form-926")).toBe(false);

    const suppressed = evaluate(
      [...otherFacts, baseAgreement],
      withDecision("decisions.scope.must_file_926", false),
    );
    expect(suppressed.files("form-926")).toBe(false);

    const spouseAgreement = {
      ...baseAgreement,
      value: { ...(baseAgreement.value as Record<string, unknown>), owner: "spouse" },
    };
    expect(evaluate([...otherFacts, spouseAgreement]).files("form-926")).toBe(false);
    expect(
      evaluate(
        [...otherFacts, spouseAgreement],
        withDecision("decisions.scope.filing_status", "married_filing_jointly"),
      ).files("form-926"),
    ).toBe(true);
  });

  it("<5% built-in-loss stock omitting gainRecognized and stated stock exceptions do not file Form 926 (926-F2, 926-F3)", () => {
    const stockOnly = {
      cash: undefined,
      intangibles: [],
      twentyYearInclusion: undefined,
      platformContribution: undefined,
    };
    const builtInLoss = transfer("loss", {
      ...stockOnly,
      interestAfterPercent: 3,
      property: [
        {
          kind: "stock_or_securities",
          transferDate: "2025-03-18",
          description: "500 sh Halvenmark Ltd",
          fairMarketValue: 30000,
          basis: 50000,
        },
      ],
    });
    expect(evaluate([...otherFacts, builtInLoss]).files("form-926")).toBe(false);

    const appreciatedStock = [
      {
        kind: "stock_or_securities" as const,
        transferDate: "2025-03-18",
        description: "500 sh Halvenmark Ltd",
        fairMarketValue: 60000,
        basis: 20000,
        gainRecognized: 40000,
      },
    ];
    const reorg = transfer("reorg", {
      ...stockOnly,
      interestAfterPercent: 25,
      property: appreciatedStock,
      section354Or356ReorganizationException: true,
    });
    expect(evaluate([...otherFacts, reorg]).files("form-926")).toBe(false);

    const reportedTaxable = transfer("taxable", {
      ...stockOnly,
      interestAfterPercent: 7,
      property: appreciatedStock,
      taxableStockTransferProperlyReported: true,
    });
    expect(evaluate([...otherFacts, reportedTaxable]).files("form-926")).toBe(false);

    const sec83 = transfer("sec83", {
      ...stockOnly,
      interestAfterPercent: 12,
      property: appreciatedStock,
      section83DeemedTransfer: true,
    });
    expect(evaluate([...otherFacts, sec83]).files("form-926")).toBe(false);
  });
});

describe("Form 926 lines", () => {
  it("prints the scenario's totals and questions", () => {
    const run = evaluate(base.facts);
    expect(run.value("1.part3_section_b.total_col_e")).toBe(72000);
    expect(run.value("1.part3_section_c.total_col_f")).toBe(32000);
    expect(run.value("1.part3_section_a.10_cash_only_property_no")).toBe(true);
    expect(run.value("2.part4.18c_recapture_1503d_no")).toBe(true);
  });

  it("line 11 reads Form 8838's agreement for the same transfer; with none it is No", () => {
    expect(evaluate(base.facts).value("1.part3_section_b.11_gain_recognition_agreement_yes")).toBe(
      true,
    );
    const noAgreement = base.facts.filter((fact) => !isGainRecognitionAgreementFactKey(fact.key));
    const run = evaluate(noAgreement);
    expect(run.value("1.part3_section_b.11_gain_recognition_agreement_no")).toBe(true);
    expect(run.value("2.part3.supplemental_row_3")).toMatch(/^Section C, column \(d\)/);
  });

  it("an agreement for another transferee does not count", () => {
    const value = { ...baseValue, transferee: { ...baseValue.transferee, name: "Other AG" } };
    const run = evaluate([...otherFacts, baseAgreement, transfer("o", value)]);
    expect(run.value("1.part3_section_b.11_gain_recognition_agreement_no")).toBe(true);
  });

  it("cash alone: line 10 Yes skips the rest of Part III", () => {
    const run = evaluate([
      ...otherFacts,
      transfer("c", { ...SMALL_CASH, interestAfterPercent: 12 }),
    ]);
    expect(run.value("1.part3_section_a.10_cash_only_property_yes")).toBe(true);
    expect(run.value("1.part3_section_a.cash_col_c")).toBe(40000);
    expect(run.value("1.part3_section_b.11_gain_recognition_agreement_yes")).toBeUndefined();
    expect(run.value("2.part3.supplemental_row_1")).toBeUndefined();
    expect(run.value("2.part4.16b_interest_after")).toBe("12");
  });

  it("Supplemental text over nine rows fills rows 1 to 8; row 9 is a gap for the sheet (specific-instructions::b01)", () => {
    const intangibles = baseValue.intangibles ?? [];
    const third = {
      ...intangibles[0],
      description: "Coating line software",
      incomeInclusion: 5000,
    };
    const run = evaluate([
      ...otherFacts,
      baseAgreement,
      transfer("l", { intangibles: [...intangibles, third] }),
    ]);
    expect(run.value("2.part3.supplemental_row_1")).toMatch(/^Description of the transfer: /);
    expect(run.value("2.part3.supplemental_row_2")).toMatch(/^Consideration received: /);
    expect(run.value("2.part3.supplemental_row_8")).toMatch(
      /^Section C, column \(d\), Coating line software/,
    );
    expect(run.field("2.part3.supplemental_row_9")).toMatchObject(UNSUPPORTED);
    expect(run.value("1.part3_section_c.total_col_f")).toBe(37000);
  });

  it("one long entry fills the first eight rows before the gap", () => {
    const long = { transferDescription: "word ".repeat(400) };
    const run = evaluate([...otherFacts, transfer("w", long)]);
    expect(run.value("2.part3.supplemental_row_1")).toMatch(/^Description of the transfer: word/);
    expect(run.value("2.part3.supplemental_row_8")).toMatch(/^word/);
    expect(run.field("2.part3.supplemental_row_9")).toMatchObject(UNSUPPORTED);
    expect(run.value("1.part3_section_b.total_col_e")).toBe(72000);
  });

  it("line 3 prints a transferring partnership; line 12b is No after a Yes on line 12a", () => {
    const partnership = {
      name: "Ridgeback Partners LP",
      ein: "00-0000927",
      partnerPickedUpProRataGain: true,
      disposingEntireInterest: false,
      disposingTradedLimitedPartnershipInterest: false,
    };
    const run = evaluate([
      ...otherFacts,
      transfer("p", { partnership, foreignBranchAssetsTransferred: true }),
    ]);
    expect(run.value("0.part1.3a_partnership_name")).toBe("Ridgeback Partners LP");
    expect(run.value("0.part1.3b_partner_pro_rata_gain_yes")).toBe(true);
    expect(run.value("0.part1.3c_disposing_entire_interest_no")).toBe(true);
    expect(run.value("1.part3_section_b.12b_domestic_corp_branch_transfer_no")).toBe(true);
  });

  it("line 14c is No with blank 14d and no Supplemental 14c/14d rows when no intangible is over 20 years or indefinite (926-F18)", () => {
    const shortLived = [
      {
        ...baseValue.intangibles![0],
        usefulLifeYears: 15,
        indefiniteUsefulLife: undefined,
      },
      {
        ...baseValue.intangibles![0],
        description: "Twenty-year patent",
        usefulLifeYears: 20,
        indefiniteUsefulLife: undefined,
      },
    ];
    const run = evaluate([
      ...otherFacts,
      transfer("short", {
        intangibles: shortLived,
        twentyYearInclusion: { chosen: true },
      }),
    ]);
    expect(run.value("2.part3.14a_intangible_over_20_years_no")).toBe(true);
    expect(run.value("2.part3.14b_indefinite_useful_life_no")).toBe(true);
    expect(run.value("2.part3.14c_chose_20_year_period_no")).toBe(true);
    expect(run.value("2.part3.14c_chose_20_year_period_yes")).toBe(false);
    expect(run.value("2.part3.14d_income_beyond_20_years")).toBeUndefined();
    const supplementalRows = Array.from({ length: 9 }, (_, i) =>
      run.value(`2.part3.supplemental_row_${i + 1}`),
    ).filter((row): row is string => typeof row === "string");
    expect(supplementalRows.some((row) => /^Line 14[cd]:/.test(row))).toBe(false);
  });

  it("an eligible 20-year inclusion election checks line 14c Yes and needs its statement attached (926-F19)", () => {
    // couladin: a $1,200,000 trade name of indefinite life, the election made, $180,000 beyond 20 years.
    const key = "attachment.926.twenty-year-inclusion-statement.brightwater";
    const chosen = evaluate(base.facts);
    expect(chosen.value("2.part3.14c_chose_20_year_period_yes")).toBe(true);
    expect(chosen.value("2.part3.14c_chose_20_year_period_no")).toBe(false);
    expect(chosen.value("2.part3.14d_income_beyond_20_years")).toBe(180000);
    expect(chosen.result.attachments).toContainEqual(
      expect.objectContaining({
        key,
        title: expect.stringMatching(/Application of the 20-year Inclusion Period/),
        documentId: "couladin-20-year-inclusion-statement",
      }),
    );
    expect(chosen.result.forms.get("form-926")?.missingInputs).not.toContain(key);

    // Without the stored statement the form waits on it, and no line changes.
    const waiting = evaluate(base.facts.filter((fact) => fact.key !== key));
    expect(waiting.result.forms.get("form-926")?.missingInputs).toContain(key);
    expect(waiting.value("2.part3.14c_chose_20_year_period_yes")).toBe(true);

    const declined = evaluate([
      ...otherFacts,
      baseAgreement,
      transfer("declined", { twentyYearInclusion: { chosen: false } }),
    ]);
    expect(declined.value("2.part3.14c_chose_20_year_period_no")).toBe(true);
    expect(declined.value("2.part3.14c_chose_20_year_period_yes")).toBe(false);
    expect(declined.value("2.part3.14d_income_beyond_20_years")).toBeUndefined();
    expect(declined.result.attachments.filter((each) => each.formId === "form-926")).toEqual([]);
  });
});

describe("Form 926 fields and copies", () => {
  const spec = getFormSpec("form-926");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  it("the three field lists hold every catalog field once", () => {
    const raw = JSON.parse(readFileSync(catalogPath(spec), "utf8")) as {
      fields: Array<{ fieldId: string }>;
    };
    const catalogIds = raw.fields.map((each) => each.fieldId.replace("form-926.", "")).sort();
    const listed = [...HEADER_FIELDS, ...BLANK_FOR_AN_INDIVIDUAL, ...CONTENT_FIELDS].sort();
    expect(listed).toEqual(catalogIds);
  });

  it("one copy for each transferee corporation, in the order recorded", () => {
    const second = transfer("second", {
      ...SMALL_CASH,
      interestAfterPercent: 15,
      transferee: { ...baseValue.transferee, name: "Kestrelmark Holdings N.V." },
    });
    const facts = [...base.facts, second];
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    const names = Array.from({ length: count }, (_, index) => {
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
      const name = form.fields.find((each) => each.fieldId.endsWith("4_transferee_name"))?.result;
      return name?.ok ? name.value : undefined;
    });
    expect(names).toEqual(["Brightwater Optik GmbH", "Kestrelmark Holdings N.V."]);
  });
});

describe("Form 926 changes nothing else", () => {
  it("removing the transfer leaves every other form's values as they were", () => {
    const withTransfer = evaluate(base.facts).result;
    const without = evaluate(base.facts.filter((fact) => !isTransfer(fact))).result;
    for (const [formId, form] of without.forms) {
      if (formId === "form-926") continue;
      const other = withTransfer.forms.get(formId);
      expect(other?.fields.map((each) => each.result)).toEqual(
        form.fields.map((each) => each.result),
      );
    }
  });
});
