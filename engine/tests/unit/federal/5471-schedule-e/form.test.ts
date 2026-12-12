/*
 * Schedule E (Form 5471) on a whole return: who files, the copies (one per
 * separate category and a TOTAL one), the answers it waits for, the boxes a
 * related constructive shareholder leaves blank, and the rest of the return
 * left as it was. The synthetic lanfear scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  makeForeignDisregardedEntityFactKey,
  SCHEDULE_E_PART,
  type ForeignCorporationFactValue,
  type ForeignCorporationScheduleEValue,
  type ForeignDisregardedEntityFactValue,
  type ScheduleEDirectTax,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { earningsBindings } from "../../../../src/federal/5471-schedule-e/earningsBindings.js";
import type { Form5471ScheduleEFilingInfo } from "../../../../src/federal/5471-schedule-e/filingInfo.js";
import { headerBindings } from "../../../../src/federal/5471-schedule-e/headerBindings.js";
import { partBindings } from "../../../../src/federal/5471-schedule-e/partBindings.js";
import { form5471ScheduleESpec } from "../../../../src/federal/5471-schedule-e/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { lanfearScenario as base } from "../../../scenarios/synthetic/lanfear/index.js";

const FORM = "form-5471-schedule-e";
const KESTREL = makeForeignCorporationFactKey("kestrel-marine");
const PART = makeForeignCorporationPartFactKey("kestrel-marine", SCHEDULE_E_PART);
const kestrel = base.facts.find((fact) => fact.key === KESTREL)!
  .value as ForeignCorporationFactValue;
const answers = base.facts.find((fact) => fact.key === PART)!
  .value as ForeignCorporationScheduleEValue;
const ALL_BINDINGS = { ...headerBindings, ...partBindings, ...earningsBindings };

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with the corporation and the Schedule E answers replaced; undefined drops them. */
function factsWith(
  corporation: Partial<ForeignCorporationFactValue> | undefined,
  scheduleE: ForeignCorporationScheduleEValue | undefined,
): TaxFactRow[] {
  return base.facts.flatMap((fact) => {
    if (fact.key === KESTREL) {
      return corporation === undefined ? [] : [{ ...fact, value: { ...kestrel, ...corporation } }];
    }
    if (fact.key === PART) return scheduleE === undefined ? [] : [{ ...fact, value: scheduleE }];
    return [fact];
  });
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-e-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const info = result.filingInfo as Form5471ScheduleEFilingInfo;
  /* A box of copy `index`, as its binding returns it. */
  const box = (index: number, id: string) => {
    const selected = form5471ScheduleESpec.copies?.select(info, index);
    const binding = ALL_BINDINGS[id];
    if (binding === undefined || selected === undefined) throw new Error(`no box ${id}`);
    return binding({} as never, selected);
  };
  const values = (formId: string) =>
    Object.fromEntries(
      (result.forms.get(formId)?.fields ?? []).map((field) => [field.fieldId, field.result]),
    );
  return { files, box, info, values, missing: form?.missingInputs ?? [] };
}

const isGap = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

describe("who files", () => {
  it("lanfear: Categories 4 and 5a file a Schedule E per category and a TOTAL one, with nothing missing", () => {
    const { files, info, box, missing } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(missing).toEqual([]);
    expect(form5471ScheduleESpec.copies?.count(info)).toBe(3);
    expect([0, 1, 2].map((index) => box(index, "0.header.a_separate_category_code"))).toEqual([
      "GEN",
      "PAS",
      "TOTAL",
    ]);
  });

  it("a Category 3 or 1b filer alone files no Schedule E; a dormant corporation's summary filing neither", () => {
    expect(evaluate(factsWith({ categories: ["3"] }, answers)).files).toBe(false);
    expect(evaluate(factsWith({ categories: ["1b"] }, answers)).files).toBe(false);
    expect(evaluate(factsWith({ categories: ["5b"] }, answers)).files).toBe(false);
    expect(evaluate(factsWith({ dormantSummaryFiling: true }, answers)).files).toBe(false);
  });

  it("Categories 1b and 5b file Schedule E and Schedule E-1 when claiming section 960 deemed-paid credits on Form 1118 (5471-schedule-e-F1)", () => {
    const with1118 = [...base.decisions, decision("decisions.scope.must_file_1118", true)];
    for (const category of ["1b", "5b"] as const) {
      const { files, box } = evaluate(factsWith({ categories: [category] }, answers), with1118);
      expect(files).toBe(true);
      expect(box(0, "0.part1_section1.5_col_l")).toBe(464374);
      expect(box(0, "1.sched_e1.4_col_b")).toBe(431603);
    }
  });

  it("no foreign corporation: no Schedule E", () => {
    const { files, info } = evaluate(factsWith(undefined, undefined));
    expect(files).toBe(false);
    expect(info.form5471ScheduleE).toBeUndefined();
  });

  it("the explicit decision wins", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_e", false),
    ];
    const { files, missing } = evaluate(factsWith({}, undefined), decisions);
    expect(files).toBe(false);
    expect(missing).toEqual([]);
  });
});

describe("answers it waits for", () => {
  it("no Schedule E fact: the header prints, the lines are blank, and the fact is missing", () => {
    const { files, box, missing } = evaluate(factsWith({}, undefined));
    expect(files).toBe(true);
    expect(missing).toEqual([PART]);
    expect(box(0, "0.header.foreign_corporation_name")).toBe("Kestrel Marine Components B.V.");
    expect(box(0, "0.part1_section1.5_col_l")).toBeUndefined();
    expect(box(0, "1.part2.election_986a1d_no")).toBeUndefined();
  });

  it("a tax translated at the payment date with no date: the fact is missing and line 5 is blank", () => {
    const row: ScheduleEDirectTax = {
      ...answers.categories[1]!.directTaxes![0]!,
      paidOn: undefined,
    };
    const scheduleE = { ...answers, categories: [{ code: "PAS", directTaxes: [row] }] };
    const { box, missing } = evaluate(factsWith({}, scheduleE));
    expect(missing).toEqual([PART]);
    expect(box(0, "0.part1_section1.1_col_k")).toBeUndefined();
    expect(box(0, "0.part1_section1.5_col_l")).toBeUndefined();
  });

  it("no category stated: the fact is missing", () => {
    expect(evaluate(factsWith({}, { ...answers, categories: [] })).missing).toEqual([PART]);
  });
});

describe("the copies", () => {
  it("the general category (copy 1)", () => {
    const { box } = evaluate(base.facts);
    expect(box(0, "0.part1_section1.1_col_l")).toBe(431603); // 382,400 / 0.8860
    expect(box(0, "0.part1_section1.2_col_l")).toBe(25271); // 21,000 / 0.8310
    expect(box(0, "0.part1_section1.5_col_l")).toBe(464374);
    expect(box(0, "0.part1_section1.6_col_m")).toBe(411550);
    expect(box(0, "1.sched_e1.3a_col_d")).toBe(-7500);
    expect(box(0, "2.sched_e1.16_col_e_x")).toBe(39371);
  });

  it("the passive category (copy 2): the December 2024 payment date's rate", () => {
    const { box } = evaluate(base.facts);
    expect(box(1, "0.part1_section1.1_col_k")).toBe("0.9513");
    expect(box(1, "0.part1_section1.1_col_l")).toBe(25229);
    expect(box(1, "1.sched_e1.13_col_a")).toBe(25229);
    expect(box(1, "1.sched_e1.15_col_a")).toBe(-25229);
    expect(box(1, "1.part3.3_col_i")).toBeUndefined();
  });

  it("the TOTAL schedule (copy 3) lists the rows and adds the boxes", () => {
    const { box } = evaluate(base.facts);
    expect(box(2, "0.part1_section1.4_col_l")).toBe(25229);
    expect(box(2, "0.part1_section1.5_col_l")).toBe(464374 + 25229);
    expect(box(2, "1.sched_e1.8_col_a")).toBe(7500 + 25229);
    expect(box(2, "1.sched_e1.15_col_a")).toBe(-(7500 + 25229));
    expect(box(2, "1.part3.4_col_i")).toBe(10835);
  });

  it("a related constructive U.S. shareholder (1c, 5c) completes Schedule E and leaves Schedule E-1 blank", () => {
    const { box, files } = evaluate(factsWith({ categories: ["5c"] }, answers));
    expect(files).toBe(true);
    expect(box(0, "0.part1_section1.5_col_l")).toBe(464374);
    expect(box(0, "1.sched_e1.4_col_b")).toBeUndefined();
    expect(box(0, "2.sched_e1.16_col_e_x")).toBeUndefined();
  });

  it("more taxes than rows: the last row names the gap and line 5 still adds every tax", () => {
    const rows = answers.categories[0]!.directTaxes!;
    const scheduleE = {
      ...answers,
      categories: [{ code: "GEN", directTaxes: [...rows, ...rows] }],
    };
    const { box } = evaluate(factsWith({}, scheduleE));
    expect(box(0, "0.part1_section1.3_col_l")).toBe(7500);
    expect(isGap(box(0, "0.part1_section1.4_col_a"))).toBe(true);
    expect(box(0, "0.part1_section1.5_col_l")).toBe(2 * 464374);
  });

  it("lines b and c print only with code 901j or an RBT code; Part II prints the election date", () => {
    const scheduleE: ForeignCorporationScheduleEValue = {
      exchangeRateElection: true,
      exchangeRateElectionDate: "2019-06-30",
      categories: [
        { code: "901j", sanctionedCountry: "XX", treatyCountry: "YY" },
        { code: "RBT PAS", sanctionedCountry: "XX", treatyCountry: "YY" },
      ],
    };
    const { box } = evaluate(factsWith({}, scheduleE));
    expect([
      box(0, "0.header.b_sanctioned_country_code"),
      box(0, "0.header.c_treaty_country_code"),
    ]).toEqual(["XX", undefined]);
    expect([
      box(1, "1.header.b_sanctioned_country_code"),
      box(1, "1.header.c_treaty_country_code"),
    ]).toEqual([undefined, "YY"]);
    expect(box(0, "1.part2.election_986a1d_yes")).toBe(true);
    expect(box(0, "1.part2.election_986a1d_no")).toBeUndefined();
    expect(box(0, "1.part2.election_date")).toBe("06/30/2019");
  });
});

describe("the rest of the return", () => {
  it("the Schedule E answers change no line of Form 5471, Schedule 1 or Form 1040", () => {
    const withAnswers = evaluate(base.facts);
    const without = evaluate(factsWith({}, undefined));
    for (const formId of ["form-5471", "schedule-1", "form-1040"]) {
      expect(without.values(formId)).toEqual(withAnswers.values(formId));
    }
  });
});

describe("category code validation and non-PTEP income-group guards (5471-schedule-e-F13)", () => {
  it("rejects prohibited 951A and FB category codes on line a", () => {
    for (const badCode of ["951A", "FB", "UNKNOWN"]) {
      const scheduleE: ForeignCorporationScheduleEValue = {
        exchangeRateElection: false,
        categories: [{ code: badCode }],
      };
      const { box } = evaluate(factsWith({}, scheduleE));
      expect(isGap(box(0, "0.header.a_separate_category_code"))).toBe(true);
    }
  });

  it("guards non-PTEP income-group taxes (subpart_f, tested, residual) outside GEN, PAS, and 901j", () => {
    const directRow: ScheduleEDirectTax = {
      ...answers.categories[0]!.directTaxes![0]!,
      group: "tested",
    };
    const rbtDirect: ForeignCorporationScheduleEValue = {
      exchangeRateElection: false,
      categories: [{ code: "RBT GEN", treatyCountry: "NL", directTaxes: [directRow] }],
    };
    const { box: directBox } = evaluate(factsWith({}, rbtDirect));
    expect(directBox(0, "0.header.a_separate_category_code")).toBe("RBT GEN");
    expect(isGap(directBox(0, "0.part1_section1.5_col_l"))).toBe(true);
    expect(isGap(directBox(0, "1.sched_e1.4_col_b"))).toBe(true);

    const rbtE1: ForeignCorporationScheduleEValue = {
      exchangeRateElection: false,
      categories: [
        {
          code: "RBT PAS",
          treatyCountry: "NL",
          earningsTaxes: { otherAdjustments: { subpart_f: 500 } },
        },
      ],
    };
    const { box: e1Box } = evaluate(factsWith({}, rbtE1));
    expect(isGap(e1Box(0, "1.sched_e1.7_col_a"))).toBe(true);
    expect(isGap(e1Box(0, "1.sched_e1.8_col_a"))).toBe(true);
  });
});

describe("a CFC-owned entity's Form 8858 Schedule J taxes on Schedule E (question-3a::b01; 5471-schedule-e-F11)", () => {
  const fdeFact = (overrides: Partial<ForeignDisregardedEntityFactValue> = {}): TaxFactRow => ({
    ...base.facts[0]!,
    id: "f-fde-kestrel-sub",
    category: "foreign",
    key: makeForeignDisregardedEntityFactKey("kestrel-gmbh"),
    value: {
      unit: "disregarded_entity",
      nameAndAddress: "Kestrel Sub GmbH, Hamburg, Germany",
      referenceId: "KESTRELSUB2025",
      countryAndEntityType: "DE GmbH",
      principalBusinessCountry: "DE",
      activityCode: "333618",
      activity: "Marine parts",
      functionalCurrency: "EUR",
      booksCustodian: "Finance Office, Rotterdam",
      taxOwner: {
        kind: "cfc",
        party: {
          nameAndAddress: `${kestrel.name}, ${kestrel.address}`,
          referenceId: kestrel.referenceId,
          countryOrganized: "NL",
          functionalCurrency: kestrel.functionalCurrency,
        },
        accountingPeriod: { begin: kestrel.periodBeginning, end: kestrel.periodEnding },
        form5471Category: 4,
      },
      incomeTaxes: [
        {
          country: "DE",
          foreignTaxYearEnd: "2025-12-31",
          currency: "EUR",
          amount: 10000,
          category: "general",
        },
      ],
      ...overrides,
    } satisfies ForeignDisregardedEntityFactValue,
  });

  const withScheduleEColumns = fdeFact({
    incomeTaxes: [
      {
        country: "DE",
        foreignTaxYearEnd: "2025-12-31",
        currency: "EUR",
        amount: 10000,
        category: "general",
        form5471ScheduleE: { incomeSubjectToTax: 40000, group: "tested" },
      },
    ],
  });

  it("a Schedule J tax without its Schedule E columns: Schedule E waits for the entity's answers", () => {
    const { box, missing } = evaluate([...base.facts, fdeFact()]);
    expect(missing).toContain(makeForeignDisregardedEntityFactKey("kestrel-gmbh"));
    expect(box(0, "0.part1_section1.5_col_l")).toBeUndefined();
  });

  it("with its columns, the entity's tax is a GEN row under the entity's name, and line 5 adds it", () => {
    const before = evaluate(base.facts).box(0, "0.part1_section1.5_col_l") as number;
    const { box, missing } = evaluate([...base.facts, withScheduleEColumns]);
    expect(missing).toEqual([]);
    expect(box(0, "0.header.a_separate_category_code")).toBe("GEN");
    const rows = [1, 2, 3, 4].map((row) => box(0, `0.part1_section1.${row}_col_a`));
    const at = rows.indexOf("Kestrel Sub GmbH, Hamburg, Germany") + 1;
    expect(at).toBeGreaterThan(0);
    expect(box(0, `0.part1_section1.${at}_col_b`)).toBe("KESTRELSUB2025");
    expect(box(0, `0.part1_section1.${at}_col_g`)).toBe(40000);
    expect(box(0, `0.part1_section1.${at}_col_j`)).toBe(10000);
    // EUR 10,000 at the 2025 average rate of 0.8860 = $11,287.
    expect(box(0, `0.part1_section1.${at}_col_l`)).toBe(11287);
    expect(box(0, "0.part1_section1.5_col_l")).toBe(before + 11287);
  });

  it("an entity tax on Schedule J at a payment-date rate waits for the Schedule E exception", () => {
    const spot = fdeFact({
      incomeTaxes: [
        {
          country: "DE",
          foreignTaxYearEnd: "2025-12-31",
          currency: "EUR",
          amount: 10000,
          category: "general",
          paidOnForSpotRate: "2024-12-16",
          form5471ScheduleE: { incomeSubjectToTax: 40000, group: "tested" },
        },
      ],
    });
    expect(evaluate([...base.facts, spot]).missing).toContain(
      makeForeignDisregardedEntityFactKey("kestrel-gmbh"),
    );
  });

  it("an entity the filer lists as a payor by hand adds no second row", () => {
    const withFdeRow: ForeignCorporationScheduleEValue = {
      ...answers,
      categories: [
        {
          ...answers.categories[0]!,
          directTaxes: [
            ...(answers.categories[0]!.directTaxes ?? []),
            {
              payorName: "Kestrel Sub GmbH",
              payorId: "KESTRELSUB2025",
              country: "DE",
              foreignTaxYearEnd: "2025-12-31",
              incomeSubjectToTax: 40000,
              localCurrency: "EUR",
              taxInLocalCurrency: 10000,
              group: "tested",
            },
          ],
        },
        ...answers.categories.slice(1),
      ],
    };
    const handOnly = evaluate(factsWith({}, withFdeRow)).box(0, "0.part1_section1.5_col_l");
    const { box, missing } = evaluate([...factsWith({}, withFdeRow), withScheduleEColumns]);
    expect(missing).toEqual([]);
    expect(box(0, "0.part1_section1.5_col_l")).toBe(handOnly);
  });
});
