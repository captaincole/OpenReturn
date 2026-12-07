/*
 * Form 8958 on a whole return: who files, the answers it asks for, the cases the
 * engine does not print, and that the form changes no other amount. The
 * synthetic careane scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  COMMUNITY_PROPERTY_KEYS,
  makeCommunityPropertyItemFactKey,
  SPOUSE_KEYS,
  type CommunityPropertyItemFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { careaneScenario as base } from "../../../scenarios/synthetic/careane/index.js";

const isCommunityFact = (fact: TaxFactRow) => fact.key.startsWith("community_property.");
const otherFacts = base.facts.filter((fact) => !isCommunityFact(fact));
const communityFacts = base.facts.filter(isCommunityFact);
const template = communityFacts.find((fact) => fact.key.startsWith("community_property.item."))!;

const itemFact = (slug: string, value: CommunityPropertyItemFactValue): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeCommunityPropertyItemFactKey(slug),
  value,
});
const domicile = (state: string): TaxFactRow => ({
  ...template,
  id: "f-domicile",
  key: COMMUNITY_PROPERTY_KEYS.domicileState,
  value: state,
});
const livingApart = (): TaxFactRow => ({
  ...template,
  id: "f-apart",
  key: COMMUNITY_PROPERTY_KEYS.spousesLivingApartRules,
  value: true,
});
const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });
const withStatus = (status: string) => [
  ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
  decision("decisions.scope.filing_status", status),
];

const wages = (slug: string, owner: "taxpayer" | "spouse", amount: number): TaxFactRow =>
  itemFact(slug, { line: "wages", description: slug, amount, basis: "community", owner });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8958-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) =>
    result.forms.get("form-8958")?.fields.find((each) => each.fieldId === `form-8958.${id}`)
      ?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const pending = () => pendingInputs(result).pendingFacts;
  return { result, files, field, value, pending };
}

const ROW_1 = "0.line.1_wages_each_employer_row_1";
const SE_TAX_ROW_1_B = "1.line.10_self_employment_tax_row_1_col_b";
const SE_TAX_ROW_1_C = "1.line.10_self_employment_tax_row_1_col_c";
const UNSUPPORTED = { ok: false, unsupported: true };

describe("Form 8958 who files", () => {
  it("files on a separate return in Texas with community property items", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-8958")).toBe(true);
    expect(run.pending()).toEqual([]);
  });

  it("does not file with no items", () => {
    expect(evaluate([...otherFacts, domicile("TX")]).files("form-8958")).toBe(false);
  });

  it("does not file on a joint return", () => {
    expect(evaluate(base.facts, withStatus("married_filing_jointly")).files("form-8958")).toBe(
      false,
    );
  });

  it("does not file in a non-CP U.S. state when no item is a CP-earned pension or part-community", () => {
    const facts = [...otherFacts, domicile("OR"), wages("or-wages", "taxpayer", 50000)];
    expect(evaluate(facts).files("form-8958")).toBe(false);
  });

  // 8958-F4: retirees in a non-CP state with a CP-earned pension, and foreign/possession domiciles.
  it("files in a non-CP U.S. state for a retiree with a pension earned while domiciled in a CP state", () => {
    const pension = itemFact("csrs-pension", {
      line: "pension",
      description: "Civil service annuity",
      amount: 12000,
      basis: "part_community",
      communityMonths: 180,
      participationMonths: 360,
      owner: "taxpayer",
    });
    const run = evaluate([...otherFacts, domicile("FL"), pension]);
    expect(run.files("form-8958")).toBe(true);
    expect(run.value("0.line.7_pension_income_row_1_col_b")).toBe(9000);
    expect(run.value("0.line.7_pension_income_row_1_col_c")).toBe(3000);
    // Also works for a pension earned wholly in a CP state (basis: "community") and when forced via must_file_8958.
    const fullCpPension = itemFact("full-cp-pension", {
      line: "pension",
      description: "CA pension",
      amount: 12000,
      basis: "community",
      owner: "taxpayer",
    });
    const forced = evaluate(
      [...otherFacts, domicile("FL"), fullCpPension],
      [...base.decisions, decision("decisions.scope.must_file_8958", true)],
    );
    expect(forced.files("form-8958")).toBe(true);
    expect(forced.value("0.line.7_pension_income_row_1_col_b")).toBe(6000);
    expect(forced.value("0.line.7_pension_income_row_1_col_c")).toBe(6000);
  });

  it("files with a named gap for unmodeled foreign country or U.S. possession domiciles (PR, FR)", () => {
    for (const code of ["PR", "FR"]) {
      const run = evaluate([...otherFacts, domicile(code), wages("wages-1", "taxpayer", 100000)]);
      expect(run.files("form-8958")).toBe(true);
      expect(run.field(`${ROW_1}_col_b`)).toMatchObject(UNSUPPORTED);
    }
  });

  // 8958-F9: single or HOH without married_during_year (or HOH lived-apart / CA RDP status) waits instead of defaulting to RDP.
  it("a single or HOH filer without married_during_year waits in any CP state and asks for it", () => {
    const txSingle = evaluate(base.facts, withStatus("single"));
    expect(txSingle.files("form-8958")).toBe(true);
    expect(txSingle.pending()).toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect(txSingle.value(`${ROW_1}_col_b`)).toBeUndefined();

    const txHoh = evaluate(base.facts, withStatus("head_of_household"));
    expect(txHoh.files("form-8958")).toBe(true);
    expect(txHoh.pending()).toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect(txHoh.value(`${ROW_1}_col_b`)).toBeUndefined();

    const caItems = [
      ...otherFacts,
      domicile("CA"),
      wages("ca-wages", "taxpayer", 40000),
      itemFact("ca-se-tax", {
        line: "self_employment_tax",
        description: "Shop",
        amount: 4238,
        basis: "community",
        owner: "taxpayer",
      }),
    ];
    const caSingle = evaluate(caItems, withStatus("single"));
    expect(caSingle.files("form-8958")).toBe(true);
    expect(caSingle.pending()).toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect(caSingle.value(SE_TAX_ROW_1_B)).toBeUndefined();
  });

  it("a confirmed RDP (married_during_year = false) files as single in California, not in Texas", () => {
    const notMarried: TaxFactRow = {
      ...template,
      id: "f-not-married",
      key: COMMUNITY_PROPERTY_KEYS.marriedDuringYear,
      value: false,
    };
    const single = withStatus("single");
    const wageItems = [wages("w1", "taxpayer", 40000), wages("w2", "spouse", 20000)];
    const ca = evaluate([...otherFacts, ...wageItems, domicile("CA"), notMarried], single);
    expect(ca.files("form-8958")).toBe(true);
    expect(ca.pending()).not.toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect(ca.value(`${ROW_1}_col_b`)).toBe(20000);
    expect(
      evaluate([...otherFacts, ...wageItems, domicile("TX"), notMarried], single).files(
        "form-8958",
      ),
    ).toBe(false);
  });

  it("a CA RDP identified by filing_status.california does not wait for married_during_year", () => {
    const caRdpStatus: TaxFactRow = {
      ...template,
      id: "f-ca-status",
      key: CA_FILING_STATUS_KEY,
      category: "filing_status",
      value: "married_filing_separately",
    };
    const run = evaluate(
      [...otherFacts, domicile("CA"), wages("w1", "taxpayer", 40000), caRdpStatus],
      withStatus("single"),
    );
    expect(run.files("form-8958")).toBe(true);
    expect(run.pending()).not.toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect(run.value(`${ROW_1}_col_b`)).toBe(20000);
  });

  it("a married head of household living apart is a spouse, not an RDP", () => {
    const hoh = withStatus("head_of_household");
    const apartLastSix: TaxFactRow = {
      ...template,
      id: "f-apart-6",
      key: SPOUSE_KEYS.livedApartLastSixMonths,
      category: "filing_status",
      value: true,
    };
    const notApart = (fact: TaxFactRow) => fact.key !== SPOUSE_KEYS.livedApartLastSixMonths;
    const texas = evaluate([...base.facts.filter(notApart), apartLastSix], hoh);
    expect(texas.files("form-8958")).toBe(true);
    expect(texas.pending()).not.toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect([texas.value(`${ROW_1}_col_b`), texas.value(`${ROW_1}_col_c`)]).toEqual([36000, 36000]);
    const california = [
      ...otherFacts.filter(notApart),
      ...communityFacts.filter((fact) => fact.key !== COMMUNITY_PROPERTY_KEYS.domicileState),
      domicile("CA"),
      apartLastSix,
    ];
    const run = evaluate(california, hoh);
    expect([run.value(SE_TAX_ROW_1_B), run.value(SE_TAX_ROW_1_C)]).toEqual([4238, 0]);
    const apartRules = evaluate([...california, livingApart()], hoh);
    expect([apartRules.value(`${ROW_1}_col_b`), apartRules.value(`${ROW_1}_col_c`)]).toEqual([
      72000, 0,
    ]);
  });

  it("a single filer married during the year is a spouse in TX and in CA", () => {
    const married: TaxFactRow = {
      ...template,
      id: "f-married",
      key: COMMUNITY_PROPERTY_KEYS.marriedDuringYear,
      value: true,
    };
    const single = withStatus("single");
    const run = evaluate([...base.facts, married], single);
    expect(run.files("form-8958")).toBe(true);
    expect(run.pending()).not.toContain(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
    expect(run.value(`${ROW_1}_col_b`)).toBe(36000);
    // In CA, a mid-year-divorced spouse gets spouse SE tax treatment (100% owner), not RDP split.
    const caDivorced = evaluate(
      [
        ...otherFacts,
        domicile("CA"),
        married,
        itemFact("se-tax", {
          line: "self_employment_tax",
          description: "Sole prop",
          amount: 10000,
          basis: "community",
          owner: "taxpayer",
        }),
      ],
      single,
    );
    expect([caDivorced.value(SE_TAX_ROW_1_B), caDivorced.value(SE_TAX_ROW_1_C)]).toEqual([
      10000, 0,
    ]);
  });

  it("files while the domicile is missing, and asks for it", () => {
    const facts = base.facts.filter((fact) => fact.key !== COMMUNITY_PROPERTY_KEYS.domicileState);
    const run = evaluate(facts);
    expect(run.files("form-8958")).toBe(true);
    expect(run.pending()).toContain(COMMUNITY_PROPERTY_KEYS.domicileState);
    expect(run.value(`${ROW_1}_col_b`)).toBeUndefined();
  });

  it("the explicit decision wins", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_8958", false)];
    expect(evaluate(base.facts, decisions).files("form-8958")).toBe(false);
  });
});

describe("Form 8958 changes no other amount", () => {
  it("every other form's fields are the same with and without the community property facts", () => {
    const values = (facts: TaxFactRow[]) => {
      const out = new Map<string, string>();
      for (const [formId, form] of evaluate(facts).result.forms) {
        if (formId === "form-8958") continue;
        for (const each of form.fields) out.set(each.fieldId, JSON.stringify(each.result));
      }
      return out;
    };
    expect(values(base.facts)).toEqual(values(otherFacts));
  });
});

describe("Form 8958 rows", () => {
  it("the living-apart rules give each spouse his or her own wages", () => {
    const run = evaluate([...base.facts, livingApart()]);
    expect([
      run.value(`${ROW_1}_col_b`),
      run.value("0.line.1_wages_each_employer_row_2_col_b"),
    ]).toEqual([72000, 0]);
  });

  it("more items than rows: the line is unsupported, the other lines still print", () => {
    const extra = [1, 2, 3].map((count) => wages(`extra-${count}`, "spouse", 1000));
    const run = evaluate([...base.facts, ...extra]);
    expect(run.field(`${ROW_1}_col_a`)).toMatchObject(UNSUPPORTED);
    expect(run.value("0.line.2_interest_income_each_payer_row_1_col_b")).toBe(600);
  });

  it("an item with no owner where its basis needs one waits, with its description printed", () => {
    const noOwner = itemFact("no-owner", {
      line: "other",
      description: "Gift fund interest",
      amount: 500,
      basis: "separate",
    });
    const run = evaluate([...base.facts, noOwner]);
    expect(run.value("1.line.12_other_items_row_2_description")).toBe("Gift fund interest");
    expect(run.value("1.line.12_other_items_row_2_col_a")).toBeUndefined();
    expect(run.pending()).toContain(noOwner.key);
  });

  it("a community part larger than the total is unsupported", () => {
    const bad = itemFact("bad-part", {
      line: "other",
      description: "Annuity",
      amount: 1000,
      basis: "part_community",
      communityAmount: 1500,
      owner: "taxpayer",
    });
    expect(evaluate([...base.facts, bad]).field("1.line.12_other_items_row_2_col_b")).toMatchObject(
      UNSUPPORTED,
    );
  });

  it("line 4 prints its one row; a second refund needs a statement", () => {
    const refund = (slug: string) =>
      itemFact(slug, {
        line: "state_income_tax_refund",
        description: slug,
        amount: 900,
        basis: "community",
      });
    const one = evaluate([...base.facts, refund("az-refund")]);
    expect([
      one.value("0.line.4_state_income_tax_refund_col_b"),
      one.value("0.line.4_state_income_tax_refund_col_c"),
    ]).toEqual([450, 450]);
    const two = evaluate([...base.facts, refund("az-refund"), refund("nm-refund")]);
    expect(two.field("0.line.4_state_income_tax_refund_col_a")).toMatchObject(UNSUPPORTED);
  });

  // 8958-F2: married partnership Line 10 + Line 9 allocate by distributive share on the form.
  it("married partnership line 10 and line 9 allocate by taxpayerDistributiveShare", () => {
    const partnershipSe = itemFact("partnership-se", {
      line: "self_employment_tax",
      description: "Vellacott & Co LLP",
      amount: 14000,
      basis: "community",
      kind: "partnership",
      taxpayerDistributiveShare: 0.5,
    });
    const run = evaluate([...otherFacts, domicile("TX"), partnershipSe]);
    expect([run.value(SE_TAX_ROW_1_B), run.value(SE_TAX_ROW_1_C)]).toEqual([7000, 7000]);
    expect([
      run.value("1.line.9_deductible_se_tax_row_1_col_b"),
      run.value("1.line.9_deductible_se_tax_row_1_col_c"),
    ]).toEqual([3500, 3500]);
  });

  // 8958-F3: RDP community SE tax waits for taxpayerAmount, then fills line 10 and line 9.
  it("RDP community self-employment tax waits for taxpayerAmount and allocates line 10 and line 9", () => {
    const notMarried: TaxFactRow = {
      ...template,
      id: "f-not-married",
      key: COMMUNITY_PROPERTY_KEYS.marriedDuringYear,
      value: false,
    };
    const seBase = {
      line: "self_employment_tax" as const,
      description: "Pacific Design Studio",
      amount: 8404,
      basis: "community" as const,
    };
    const waiting = evaluate(
      [...otherFacts, domicile("CA"), notMarried, itemFact("rdp-se", seBase)],
      withStatus("single"),
    );
    expect(waiting.pending()).toContain(makeCommunityPropertyItemFactKey("rdp-se"));
    expect(waiting.value(SE_TAX_ROW_1_B)).toBeUndefined();
    expect(waiting.value("1.line.9_deductible_se_tax_row_1_col_b")).toBeUndefined();

    const answered = evaluate(
      [
        ...otherFacts,
        domicile("CA"),
        notMarried,
        itemFact("rdp-se", { ...seBase, taxpayerAmount: 1339 }),
      ],
      withStatus("single"),
    );
    expect([answered.value(SE_TAX_ROW_1_B), answered.value(SE_TAX_ROW_1_C)]).toEqual([1339, 7065]);
    expect([
      answered.value("1.line.9_deductible_se_tax_row_1_col_b"),
      answered.value("1.line.9_deductible_se_tax_row_1_col_c"),
    ]).toEqual([670, 3532]);
  });
});
