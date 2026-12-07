/*
 * Schedule A (Form 8992) reads a CFC's line 6, name and reference ID from its
 * Form 5471 and separate Schedule I-1 when those answers are stated
 * (federal/8992-schedule-a/sources.ts). The synthetic alliandre scenario is
 * the base: Kaasveld's shares are stated, its line 6 is Schedule I-1's. The
 * moghedien scenario adds a tested loss CFC.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  type CfcTestedItemValue,
  type ForeignCorporationFactValue,
  type ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { alliandreScenario as base } from "../../../scenarios/synthetic/alliandre/index.js";
import { moghedienScenario } from "../../../scenarios/synthetic/moghedien/index.js";

const FORM = "form-8992-schedule-a";
const SLUG = "kaasveld-precisie";
const SHARES = makeCfcTestedItemFactKey(SLUG);
const CORPORATION = makeForeignCorporationFactKey(SLUG);
const SCHEDULE_I_1 = makeForeignCorporationPartFactKey(
  SLUG,
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
);

const valueOf = <T>(key: string) => base.facts.find((fact) => fact.key === key)!.value as T;
const shares = valueOf<CfcTestedItemValue>(SHARES);
const corporation = valueOf<ForeignCorporationFactValue>(CORPORATION);
const testedIncome = valueOf<ForeignCorporationTestedIncomeValue>(SCHEDULE_I_1);

/* The base facts with one fact's value replaced; null drops it. */
function withFact(key: string, value: unknown, facts: TaxFactRow[] = base.facts): TaxFactRow[] {
  return facts.flatMap((fact) => {
    if (fact.key !== key) return [fact];
    return value === null ? [] : [{ ...fact, value }];
  });
}

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-sources-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const missing = result.filingInfo.missingInputs?.[FORM] ?? [];
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok === true && mustFile.value === true;
  };
  const pending = pendingInputs(result).pendingFacts;
  return { value, isGap, missing, files, pending };
}

describe("a CFC with Schedule I-1 answers (irs-8992-inst-2025::sec::schedule-a::b03)", () => {
  it("columns (a) to (c) come from Form 5471 and Schedule I-1 line 6; the shares from the fact", () => {
    const { value, missing } = evaluate();
    expect(missing).toEqual([]);
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld Precisie B.V.");
    expect(value(FORM, "0.line.row_1_col_b")).toBe("KAASVELD2016");
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
    expect(value(FORM, "0.line.row_1_col_e")).toBe(172686);
    expect(value("schedule-1", "0.line.8o")).toBe(149322);
  });

  it("a name and reference ID stated in the fact are not read: Form 5471's print", () => {
    const facts = withFact(SHARES, { ...shares, name: "Other Name B.V.", referenceId: "OTHER1" });
    const { value } = evaluate(facts);
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld Precisie B.V.");
    expect(value(FORM, "0.line.row_1_col_b")).toBe("KAASVELD2016");
  });

  it("Schedule I-1's answers move column (c): a tested loss moves it to column (d)", () => {
    const loss = { ...testedIncome, allocableDeductions: 4300000 };
    const facts = withFact(SCHEDULE_I_1, loss, withFact(SHARES, { proRataShare: 16930 }));
    const { value } = evaluate(facts);
    // 4,200,000 − 4,300,000 = −100,000 euros; ÷ 0.886 = −112,867.
    expect(value(FORM, "0.line.row_1_col_c")).toBeUndefined();
    expect(value(FORM, "0.line.row_1_col_d")).toBe(112867);
    expect(value(FORM, "0.line.row_1_col_f")).toBe(16930);
  });

  it("line 6 stated in the fact and equal to Schedule I-1 to the dollar: Schedule I-1 is read", () => {
    const { value } = evaluate(withFact(SHARES, { ...shares, testedIncomeOrLoss: 1151241.6 }));
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
    expect(value("schedule-1", "0.line.8o")).toBe(149322);
  });

  it("line 6 stated in the fact and different: a gap that names both, on Form 8992 and line 8o too", () => {
    const { isGap } = evaluate(withFact(SHARES, { ...shares, testedIncomeOrLoss: 1000000 }));
    expect(isGap(FORM, "0.line.row_1_col_c")).toBe(true);
    expect(isGap("form-8992", "0.part2.5_gilti")).toBe(true);
    expect(isGap("schedule-1", "0.line.8o")).toBe(true);
  });

  it("no shares stated: the row waits for the fact", () => {
    const { missing, value } = evaluate(withFact(SHARES, {}));
    expect(missing).toEqual([SHARES]);
    expect(value("schedule-1", "0.line.8o")).toBeUndefined();
  });

  it("a share above the CFC's own Schedule I-1 amount waits for the fact again", () => {
    const { missing } = evaluate(withFact(SHARES, { ...shares, proRataShareOfQbai: 2500000 }));
    expect(missing).toEqual([SHARES]);
  });

  it("Schedule I-1 with no rate for its year: Schedule A shows the gap", () => {
    const fiscal = { ...corporation, periodBeginning: "2024-12-01", periodEnding: "2025-11-30" };
    const { isGap } = evaluate(withFact(CORPORATION, fiscal));
    expect(isGap(FORM, "0.line.row_1_col_c")).toBe(true);
  });
});

describe("a CFC with no Schedule I-1 answers keeps its fact as the source", () => {
  it("Schedule I-1 answers not stated: the fact's own line 6 and name print", () => {
    const stated = {
      ...shares,
      name: "Kaasveld (stated)",
      referenceId: "KV1",
      testedIncomeOrLoss: 1151242,
    };
    const facts = withFact(SCHEDULE_I_1, null, withFact(SHARES, stated));
    const { value } = evaluate(facts);
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld (stated)");
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
  });

  it("no Form 5471 fact at all: the same", () => {
    const stated = {
      ...shares,
      name: "Kaasveld (stated)",
      referenceId: "KV1",
      testedIncomeOrLoss: 500000,
    };
    const facts = withFact(CORPORATION, null, withFact(SHARES, stated));
    const { value, missing } = evaluate(facts);
    expect(missing).toEqual([]);
    expect(value(FORM, "0.line.row_1_col_c")).toBe(500000);
  });
});

/*
 * Schedule I-1 answers and no cfc_tested_item fact: a Category 4, 5a, or 5b
 * filer who owns section 958(a) stock of the CFC is a U.S. shareholder
 * (irs-5471-inst-2025::sec::category-5-filers::b01, ::b04; ::item-b-category-of-filer::b01;
 * 26 U.S.C. § 957(a)), so Form 8992 files (irs-8992-inst-2025::sec::who-must-file::b01)
 * and the shares are asked.
 */
describe("Schedule I-1 answers alone (irs-8992-inst-2025::sec::who-must-file::b01)", () => {
  const noShares = withFact(SHARES, null);

  it("file Form 8992 and Schedule A, print what Schedule I-1 gives and ask for the shares", () => {
    const { value, missing, files, pending } = evaluate(noShares);
    expect(files(FORM)).toBe(true);
    expect(files("form-8992")).toBe(true);
    expect(missing).toEqual([SHARES]);
    expect(pending).toContain(SHARES);
    expect(value(FORM, "0.header.name_us_shareholder")).toBe("Alliandre Marivaine");
    expect(value(FORM, "0.line.row_1_col_a")).toBe("Kaasveld Precisie B.V.");
    expect(value(FORM, "0.line.row_1_col_b")).toBe("KAASVELD2016");
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
    expect(value(FORM, "0.line.row_1_col_e")).toBeUndefined();
    expect(value(FORM, "0.line.total_col_c")).toBeUndefined();
  });

  it("the lines that need the shares wait: Form 8992, Schedule 1 lines 8o, 9 and 10, Form 1040 line 8", () => {
    const { value, isGap, files } = evaluate(noShares);
    expect(value("form-8992", "0.part1.1_sum_net_tested_income")).toBeUndefined();
    expect(value("form-8992", "0.part2.5_gilti")).toBeUndefined();
    expect(files("schedule-1")).toBe(true);
    expect(value("schedule-1", "0.line.8o")).toBeUndefined();
    expect(value("schedule-1", "0.line.9")).toBeUndefined();
    expect(value("schedule-1", "0.line.10")).toBeUndefined();
    expect(isGap("schedule-1", "0.line.10")).toBe(false);
    expect(value("form-1040", "line.8")).toBeUndefined();
  });

  it("with the shares stated, the amounts compute", () => {
    const { value, missing } = evaluate(withFact(SHARES, shares));
    expect(missing).toEqual([]);
    expect(value(FORM, "0.line.row_1_col_e")).toBe(172686);
    expect(value("schedule-1", "0.line.8o")).toBe(149322);
  });

  it("Form 8992 decided off: neither form files, nothing is asked, line 8o stays blank", () => {
    const off: AIDecisionRow = {
      ...base.decisions[0],
      id: "d-must-file-8992",
      decisionKey: "decisions.scope.must_file_8992",
      decision: false,
    };
    const { value, missing, files, pending } = evaluate(noShares, [...base.decisions, off]);
    expect(files(FORM)).toBe(false);
    expect(files("form-8992")).toBe(false);
    expect(missing).toEqual([]);
    expect(pending).not.toContain(SHARES);
    expect(value("schedule-1", "0.line.8o")).toBeUndefined();
    expect(value("form-1040", "line.9")).toBe(152000);
  });

  it("a Category 5c filer owns no section 958(a) stock (::category-5-filers::b06): no row", () => {
    const related = { ...corporation, categories: ["5c" as const] };
    const { files, missing } = evaluate(withFact(CORPORATION, related, noShares));
    expect(files("form-8992")).toBe(false);
    expect(missing).toEqual([]);
  });

  it("Category 4 filer owning section 958(a) stock files Form 8992 and Schedule A (::item-b-category-of-filer::b01, usc-26-2025::sec::s957::a)", () => {
    const control = { ...corporation, categories: ["4" as const] };
    const { value, missing, files, pending } = evaluate(withFact(CORPORATION, control, noShares));
    expect(files(FORM)).toBe(true);
    expect(files("form-8992")).toBe(true);
    expect(missing).toEqual([SHARES]);
    expect(pending).toContain(SHARES);
    expect(value(FORM, "0.line.row_1_col_c")).toBe(1151242);
  });

  it("Category 5a or 4 filer with constructive-only ownership (ownsSection958aStock: false) is exempt (26 CFR 1.6038-5(d)): no row", () => {
    for (const category of ["5a", "4"] as const) {
      const constructiveOnly = {
        ...corporation,
        categories: [category],
        ownsSection958aStock: false,
      };
      const { files, missing } = evaluate(withFact(CORPORATION, constructiveOnly, noShares));
      expect(files(FORM)).toBe(false);
      expect(files("form-8992")).toBe(false);
      expect(missing).toEqual([]);
    }
  });

  it("Schedule I-1 with no rate for its year: the gap, and nothing waits", () => {
    const fiscal = { ...corporation, periodBeginning: "2024-12-01", periodEnding: "2025-11-30" };
    const { isGap, missing } = evaluate(withFact(CORPORATION, fiscal, noShares));
    expect(missing).toEqual([]);
    expect(isGap(FORM, "0.line.row_1_col_c")).toBe(true);
    expect(isGap("schedule-1", "0.line.8o")).toBe(true);
  });
});

describe("a tested loss CFC from Schedule I-1 (moghedien: Brightwater)", () => {
  const LOSS_SHARES = makeCfcTestedItemFactKey("brightwater-lens-works");
  const INCOME_SHARES = makeCfcTestedItemFactKey("kestrel-instruments");
  const facts = moghedienScenario.facts;
  const run = (rows: TaxFactRow[]) => {
    const result = evaluateScenario({
      filing: { id: "schedule-a-loss-test", taxYear: moghedienScenario.taxYear },
      facts: rows,
      decisions: moghedienScenario.decisions,
      authEmail: null,
    });
    const value = (id: string) => {
      const found = result.forms
        .get(FORM)
        ?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    return { value, missing: result.filingInfo.missingInputs?.[FORM] ?? [] };
  };

  it("no shares: column (d) prints line 6 as a positive amount; column (f) waits", () => {
    const { value, missing } = run(
      withFact(LOSS_SHARES, null, withFact(INCOME_SHARES, null, facts)),
    );
    expect(missing).toEqual([INCOME_SHARES, LOSS_SHARES]);
    expect(value("0.line.row_2_col_a")).toBe("Brightwater Lens Works Ltd");
    expect(value("0.line.row_2_col_b")).toBe("BRIGHTWATER2022");
    expect(value("0.line.row_2_col_c")).toBeUndefined();
    expect(value("0.line.row_2_col_d")).toBe(151515);
    expect(value("0.line.row_2_col_f")).toBeUndefined();
  });

  it("with its shares: columns (f) and (h), and line 1 nets the loss", () => {
    const { value, missing } = run(facts);
    expect(missing).toEqual([]);
    expect(value("0.line.row_2_col_f")).toBe(151515);
    expect(value("0.line.row_2_col_h")).toBe(43478);
    expect(value("0.line.total_col_f")).toBe(151515);
    expect(value("0.line.total_col_l")).toBe(158854);
  });
});
