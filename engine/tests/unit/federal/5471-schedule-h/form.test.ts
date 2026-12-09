/*
 * Separate Schedule H (Form 5471) on a whole return: who files, the copies,
 * the answers it waits for, line 1's source, DASTM and the dollar corporation,
 * and that Form 1040 does not change. The synthetic asmodean scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleHFactKey,
  type ForeignCorporationEarningsAndProfitsValue,
  type ForeignCorporationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5471ScheduleHFilingInfo } from "../../../../src/federal/5471-schedule-h/filingInfo.js";
import { form5471ScheduleHSpec } from "../../../../src/federal/5471-schedule-h/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { asmodeanScenario as base } from "../../../scenarios/synthetic/asmodean/index.js";

const FORM = "form-5471-schedule-h";
const SLUG = "brennholz-keramik";
const MAIN = makeForeignCorporationFactKey(SLUG);
const PART = makeForeignCorporationScheduleHFactKey(SLUG);
const mainOf = () => base.facts.find((fact) => fact.key === MAIN)!;
const corporation = mainOf().value as ForeignCorporationFactValue;
const earnings = base.facts.find((fact) => fact.key === PART)!
  .value as ForeignCorporationEarningsAndProfitsValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (key: string, value: unknown): TaxFactRow => ({
  ...mainOf(),
  id: `f-${key}`,
  key,
  value,
});

/* The base facts with the corporation and its Schedule H answers changed (undefined drops the answers). */
function factsWith(
  main: Partial<ForeignCorporationFactValue>,
  part: Partial<ForeignCorporationEarningsAndProfitsValue> | undefined,
  extra: TaxFactRow[] = [],
): TaxFactRow[] {
  const others = base.facts.filter((fact) => fact.key !== MAIN && fact.key !== PART);
  const mainRow = row(MAIN, { ...corporation, ...main });
  const partRows = part === undefined ? [] : [row(PART, { ...earnings, ...part })];
  return [...others, mainRow, ...partRows, ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-5471-schedule-h-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const line = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const info = result.filingInfo as unknown as Form5471ScheduleHFilingInfo;
  return { files, field, line, missing: form?.missingInputs ?? [], info, result };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

describe("who files", () => {
  it("a Category 4 and 5a filer files one Schedule H for the corporation", () => {
    const { files, missing } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(missing).toEqual([]);
  });

  it.each([["5a"], ["4"]])("Category %s alone files it", (category) => {
    const { files } = evaluate(factsWith({ categories: [category as "4"] }, {}));
    expect(files).toBe(true);
  });

  it.each([["3"], ["5b"], ["5c"], ["1a"]])("Category %s alone does not", (category) => {
    const { files } = evaluate(factsWith({ categories: [category as "3"] }, {}));
    expect(files).toBe(false);
  });

  it("a dormant corporation's summary filing completes no Schedule H", () => {
    const { files } = evaluate(factsWith({ dormantSummaryFiling: true }, {}));
    expect(files).toBe(false);
  });

  it("the explicit decision wins", () => {
    const no = [...base.decisions, decision("decisions.scope.must_file_5471_schedule_h", false)];
    expect(evaluate(base.facts, no).files).toBe(false);
  });

  it("no foreign corporation fact: no Schedule H", () => {
    const facts = base.facts.filter((fact) => fact.key !== MAIN && fact.key !== PART);
    expect(evaluate(facts).files).toBe(false);
  });
});

describe("the answers it waits for", () => {
  it("no schedule_h fact: the header prints, the lines are blank, and the part key is missing", () => {
    const { line, missing } = evaluate(factsWith({}, undefined));
    expect(missing).toEqual([PART]);
    expect(line("0.header.foreign_corporation_name")).toBe("Brennholz Keramik GmbH");
    expect(line("0.line.1_net_income_foreign_books")).toBeUndefined();
    expect(line("0.line.5d_earnings_profits_usd")).toBeUndefined();
  });

  it("a Category 5a filer with no Schedule C and no foreign book income waits on the corporation's fact", () => {
    const { line, missing } = evaluate(
      factsWith({ categories: ["5a"], incomeStatement: undefined }, {}),
    );
    expect(missing).toEqual([MAIN]);
    expect(line("0.line.1_net_income_foreign_books")).toBeUndefined();
    expect(line("0.line.5e_exchange_rate")).toBe("0.8862");
  });

  it("a Schedule C line missing its functional currency amount makes line 1 wait", () => {
    const statement = { ...corporation.incomeStatement, interest: { usDollars: 4746 } };
    const { missing } = evaluate(factsWith({ incomeStatement: statement }, {}));
    expect(missing).toContain(MAIN);
  });
});

describe("line 1", () => {
  it("books in U.S. GAAP: Schedule C line 22 in functional currency", () => {
    expect(evaluate(base.facts).line("0.line.1_net_income_foreign_books")).toBe(96500);
  });

  it("books in a foreign GAAP: the stated net income per the foreign books", () => {
    const { line } = evaluate(factsWith({}, { netIncomePerForeignBooks: 91250.4 }));
    expect(line("0.line.1_net_income_foreign_books")).toBe(91250);
    expect(line("0.line.5a_current_earnings_profits")).toBe(91250 + 16300 - 5900);
  });

  it("subtracts Form 5471 Schedule G line 9b section 367(d) E&P reduction into line 2i (5471-schedule-h-F1)", () => {
    const with367d = evaluate(
      factsWith(
        {
          otherInformation: {
            ...corporation.otherInformation!,
            section367dIntangibles: true,
            section367dEarningsReduction: 50000,
          },
        },
        { adjustments: { ...earnings.adjustments, other: undefined } },
      ),
    );
    expect(with367d.line("0.line.2i_col_net_subtractions")).toBe(50000);
    expect(with367d.line("0.line.2i_col_net_additions")).toBeUndefined();

    // When section367dIntangibles is false, section367dEarningsReduction is ignored.
    const without367d = evaluate(
      factsWith(
        {
          otherInformation: {
            ...corporation.otherInformation!,
            section367dIntangibles: false,
            section367dEarningsReduction: 50000,
          },
        },
        { adjustments: { ...earnings.adjustments, other: undefined } },
      ),
    );
    expect(without367d.line("0.line.2i_col_net_subtractions")).toBeUndefined();
  });
});

describe("the dollar corporation and DASTM", () => {
  it("functional currency USD: line 1 is the dollar line 22, 5d is 5c, the rate 1.0000", () => {
    const { line } = evaluate(factsWith({ functionalCurrency: "USD" }, {}));
    // Schedule C line 22 in dollars: 149,160 − 37,290 − 2,825.
    expect(line("0.line.1_net_income_foreign_books")).toBe(109045);
    expect(line("0.line.5d_earnings_profits_usd")).toBe(
      line("0.line.5c_combined_earnings_profits"),
    );
    expect(line("0.line.5e_exchange_rate")).toBe("1.0000");
  });

  it("DASTM: line 1 is the dollar line 22, line 5b prints, and 5d is 5c", () => {
    const { line } = evaluate(
      factsWith({ functionalCurrency: "ARS" }, { usesDastm: true, dastmGainOrLoss: -2400 }),
    );
    expect(line("0.line.1_net_income_foreign_books")).toBe(109045);
    expect(line("0.line.5b_dastm_gain_or_loss")).toBe(-2400);
    expect(line("0.line.5c_combined_earnings_profits")).toBe(109045 + 16300 - 5900 - 2400);
    expect(line("0.line.5d_earnings_profits_usd")).toBe(117045);
    expect(line("0.line.5e_exchange_rate")).toBe("1.0000");
  });

  it("line 5b stays blank without DASTM, even when an amount is stated", () => {
    const { line } = evaluate(factsWith({}, { dastmGainOrLoss: -2400 }));
    expect(line("0.line.5b_dastm_gain_or_loss")).toBeUndefined();
  });

  it("a currency the engine has no rate for: lines 5d and 5e are gaps, line 5c still prints", () => {
    const { field, line } = evaluate(factsWith({ functionalCurrency: "ARS" }, {}));
    expect(line("0.line.5c_combined_earnings_profits")).toBe(106900);
    expect(isGap(field("0.line.5d_earnings_profits_usd"))).toBe(true);
    expect(isGap(field("0.line.5e_exchange_rate"))).toBe(true);
  });
});

describe("section 901(j) rows", () => {
  const countries = ["SY", "IR", "KN", "CU", "SD"].map((countryCode) => ({
    countryCode,
    amount: 100,
  }));

  it("four countries fill rows (A) to (D)", () => {
    const { line } = evaluate(factsWith({}, { section901jCategory: countries.slice(0, 4) }));
    expect(line("0.line.5c_iii_d_country_code")).toBe("CU");
    expect(line("0.line.5c_iii_d_amount")).toBe(100);
    expect(line("0.line.5c_i_general_category")).toBe(106900 - 8400 - 400);
  });

  it("a fifth country is a gap on row (D): it goes on an attached sheet", () => {
    const { field, line } = evaluate(factsWith({}, { section901jCategory: countries }));
    expect(isGap(field("0.line.5c_iii_d_amount"))).toBe(true);
    expect(line("0.line.5c_iii_c_amount")).toBe(100);
    expect(line("0.line.5c_i_general_category")).toBe(106900 - 8400 - 500);
  });
});

describe("a category with no amount", () => {
  it("no passive income: line 5c(ii) is blank, not 0", () => {
    const { line } = evaluate(factsWith({}, { passiveCategory: 0, section901jCategory: [] }));
    expect(line("0.line.5c_ii_passive_category")).toBeUndefined();
    expect(line("0.line.5c_i_general_category")).toBe(106900);
  });
});

describe("copies", () => {
  it("one copy per corporation that completes it, each with its own lines", () => {
    const second = "loire-faience";
    const extra = [
      row(makeForeignCorporationFactKey(second), { ...corporation, name: "Loire Faïence SARL" }),
      row(makeForeignCorporationScheduleHFactKey(second), {
        adjustments: { depreciation: -1000 },
        passiveCategory: 0,
      }),
    ];
    const { info } = evaluate(factsWith({}, {}, extra));
    expect(form5471ScheduleHSpec.copies?.count(info as never)).toBe(2);
    const copies = info.form5471ScheduleH ?? [];
    expect(copies.map((copy) => copy.form5471.fact.name)).toEqual([
      "Brennholz Keramik GmbH",
      "Loire Faïence SARL",
    ]);
    expect(copies[1]!.lines?.line5c).toBe(96500 - 1000);
    expect(copies[1]!.lines?.generalCategory).toBe(95500);
  });

  it("the spouse's corporation on a return that is not joint files no copy", () => {
    const { files } = evaluate(factsWith({ owner: "spouse" }, {}));
    expect(files).toBe(false);
  });
});

describe("nothing else changes", () => {
  it("Form 1040 and Schedule 1 are the same with or without the Schedule H answers", () => {
    const values = (facts: TaxFactRow[]) => {
      const { result } = evaluate(facts);
      return ["form-1040", "schedule-1"].flatMap((formId) =>
        (result.forms.get(formId)?.fields ?? []).map((each) => [
          each.fieldId,
          JSON.stringify(each.result),
        ]),
      );
    };
    expect(values(factsWith({}, undefined))).toEqual(values(base.facts));
  });
});
