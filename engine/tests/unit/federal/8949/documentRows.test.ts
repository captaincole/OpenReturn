/*
 * Form 8949 rows that a document other than Form 1099-B or 1099-DA gives
 * (law audit 8949-F8, F9, F10): a Form 1099-DIV box 3 nondividend
 * distribution above the basis, a charitable gift annuity's Form 1099-R box 3,
 * and a sale of real estate that a Form 1099-S reports. The base is the
 * synthetic arinvar return with its own sales, carryovers and capital gain
 * distributions taken out.
 */

import { describe, expect, it } from "vitest";
import {
  makeForm1099SFactKey,
  makeNondividendDistributionFactKey,
  makeRealEstateSaleFactKey,
  makeRetirementDistributionFactKey,
  realEstateSaleKeyForForm,
  type MainHomeExclusion,
  type NondividendDistributionFactValue,
  type RealEstateSaleFactValue,
  type RetirementDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { arinvarScenario as base } from "../../../scenarios/synthetic/arinvar/index.js";

const isTrade = (fact: TaxFactRow) => fact.key.includes(".trades.");
const dividendFact = base.facts.find((fact) => fact.key.endsWith(".dividends"))!;

const withBoxes = (change: Record<string, number | undefined>): TaxFactRow => ({
  ...dividendFact,
  value: {
    ...(dividendFact.value as object),
    box2a: undefined,
    box2b: undefined,
    box2d: undefined,
    ...change,
  },
});

const otherFacts = base.facts.filter(
  (fact) => !isTrade(fact) && fact.category !== "capital_gains" && fact !== dividendFact,
);
const decisions = base.decisions.filter(
  (row) => !row.decisionKey.endsWith(".form_8949_box") && !row.decisionKey.includes("reportable"),
);

const factOf = (id: string, key: string, category: string, value: unknown): TaxFactRow => ({
  ...dividendFact,
  id,
  key,
  category,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8949-document-rows", taxYear: base.taxYear },
    facts: [...otherFacts, ...facts],
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, value, files, line: (id: string) => value("schedule-d", id), result };
}

const nondividend = (value: NondividendDistributionFactValue): TaxFactRow =>
  factOf(
    "f-nondividend",
    makeNondividendDistributionFactKey(dividendFact.key),
    "capital_gains",
    value,
  );

/*
 * "After you have recovered your entire cost (or other basis) in a share, any
 * later nondividend distribution allocable to that share is taxable as a
 * capital gain"; "Enter the taxable part of the distribution in columns (d)
 * and (h)" (irs-8949-inst-2025::sec::part-ii::b13, b14).
 */
describe("8949-F9: a Form 1099-DIV box 3 nondividend distribution", () => {
  const exhausted = { shares: 100, dateAcquired: "01/02/2015", basis: 0 };

  it("asks for the shareholder's blocks; Schedule D waits", () => {
    const run = evaluate([withBoxes({ box3: 2000 })]);
    expect(run.files("schedule-d")).toBe(true);
    expect(pendingInputs(run.result).pendingFacts).toContain(
      makeNondividendDistributionFactKey(dividendFact.key),
    );
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
  });

  it("a $2,000 distribution on stock with $0 basis left is a $2,000 long-term gain, box F", () => {
    const run = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({ dateOfDistribution: "09/15/2025", blocks: [exhausted] }),
    ]);
    expect(run.value("form-8949", "1.part2.box_f_long_term_not_on_1099b")).toBe(true);
    expect(run.value("form-8949", "1.part2.row1_description")).toBe(
      (dividendFact.value as { payerName: string }).payerName,
    );
    expect(run.value("form-8949", "1.part2.row1_proceeds")).toBe(2000);
    expect(run.value("form-8949", "1.part2.row1_cost_basis")).toBeUndefined();
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(2000);
    expect(run.line("0.line.10_gain_loss")).toBe(2000);
    expect(run.value("form-1040", "line.7a")).toBe(2000);
  });

  it("reports only the part above the basis, and nothing while the basis covers it", () => {
    const partly = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({ dateOfDistribution: "09/15/2025", blocks: [{ ...exhausted, basis: 1500 }] }),
    ]);
    expect(partly.line("0.line.10_gain_loss")).toBe(500);
    const covered = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({ dateOfDistribution: "09/15/2025", blocks: [{ ...exhausted, basis: 5000 }] }),
    ]);
    expect(covered.files("schedule-d")).toBe(false);
    expect(covered.value("form-1040", "line.7a")).toBeUndefined();
  });

  it("takes a block's own part when the statement covers more than one stock", () => {
    const run = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({
        dateOfDistribution: "09/15/2025",
        blocks: [
          { shares: 10, dateAcquired: "01/02/2015", basis: 0, distribution: 1800 },
          { shares: 90, dateAcquired: "01/02/2015", basis: 1000, distribution: 200 },
        ],
      }),
    ]);
    expect(run.line("0.line.10_gain_loss")).toBe(1800);
  });
});

/*
 * "If you are the beneficiary of a charitable gift annuity and receive a Form
 * 1099-R showing an amount in box 3, report the box 3 amount on Part II with
 * box F or box L checked. Enter "Form 1099-R" in column (a). Enter the box 3
 * amount in column (d). Also, complete column (h)"
 * (irs-8949-inst-2025::sec::part-ii::b09, b10).
 */
describe("8949-F8: a charitable gift annuity's Form 1099-R box 3", () => {
  const annuity = (change: Partial<RetirementDistributionFactValue>): TaxFactRow =>
    factOf("f-annuity", makeRetirementDistributionFactKey("hope-charity", "cga"), "retirement", {
      payerName: "Hope Charity",
      box1: 10000,
      box2a: 8000,
      box3: 5000,
      box7: "F",
      box7IraSepSimple: false,
      ...change,
    });

  it("is a box F row: Form 1099-R in (a), $5,000 in (d) and (h), (e) blank", () => {
    const run = evaluate([withBoxes({}), annuity({})]);
    expect(run.value("form-8949", "1.part2.box_f_long_term_not_on_1099b")).toBe(true);
    expect(run.value("form-8949", "1.part2.row1_description")).toBe("Form 1099-R");
    expect(run.value("form-8949", "1.part2.row1_proceeds")).toBe(5000);
    expect(run.value("form-8949", "1.part2.row1_cost_basis")).toBeUndefined();
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(5000);
    expect(run.value("form-8949", "1.part2.totals_gain_loss")).toBe(5000);
    expect(run.value("schedule-d", "0.line.10_gain_loss")).toBe(5000);
  });

  /* Until Form 1040 line 5b takes box 3 off box 2a, the gain would count twice. */
  it("holds Schedule D line 16 as a gap while line 5b counts all of box 2a", () => {
    const run = evaluate([withBoxes({}), annuity({})]);
    expect(run.field("schedule-d", "1.line.16_combined_gain_loss")).toMatchObject({
      unsupported: true,
    });
  });

  it("gives no row without code F or without box 3", () => {
    const pension = evaluate([withBoxes({}), annuity({ box7: "7" })]);
    expect(pension.files("form-8949")).toBe(false);
    const noGain = evaluate([withBoxes({}), annuity({ box3: undefined })]);
    expect(noGain.files("form-8949")).toBe(false);
  });
});

/*
 * A sale of real estate held as a capital asset, from the sale fact that names
 * its Form 1099-S (law audit 8949-F10): "If you receive ... Form 1099-S ...
 * always report the proceeds (sales price) shown on the form ... in column (d)
 * of Form 8949" (irs-8949-inst-2025::sec::purpose-of-form::b01).
 */
describe("8949-F10: a sale of real estate reported on Form 1099-S", () => {
  const formKey = makeForm1099SFactKey("test-title", "closing");
  const form1099S = (box2: number) =>
    factOf("f-1099s", formKey, "other", {
      filerName: "Test Title Co",
      box1: "2025-05-01",
      box2,
      box3: "1 Main St",
    });
  const qualifies: MainHomeExclusion = {
    ownershipTestMet: true,
    useTestMet: true,
    excludedGainOnAnotherHomeWithinTwoYears: false,
    depreciationAfterMay1997: 0,
    nonqualifiedUseAfter2008: false,
  };
  const saleFact = (change: Partial<RealEstateSaleFactValue>) =>
    factOf("f-sale", makeRealEstateSaleFactKey("main-st"), "capital_gains", {
      description: "1 Main St",
      dateAcquired: "06/01/2015",
      dateSold: "05/01/2025",
      form1099SKey: formKey,
      basis: 150000,
      use: "investment",
      ...change,
    });

  it("land sold for $250,000 with a $150,000 basis is a $100,000 box F gain", () => {
    const run = evaluate([withBoxes({}), form1099S(250000), saleFact({})]);
    expect(run.value("form-8949", "1.part2.box_f_long_term_not_on_1099b")).toBe(true);
    expect(run.value("form-8949", "1.part2.row1_description")).toBe("1 Main St");
    expect(run.value("form-8949", "1.part2.row1_proceeds")).toBe(250000);
    expect(run.value("form-8949", "1.part2.row1_cost_basis")).toBe(150000);
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(100000);
    expect(run.line("0.line.10_gain_loss")).toBe(100000);
    expect(run.value("form-1040", "line.7a")).toBe(100000);
  });

  /* The instructions' example (part-ii::b29, b30): "EH", ($220,000), -0-. */
  it("a main home with its gain excluded: codes EH, ($220,000) in (g), -0- in (h)", () => {
    const run = evaluate([
      withBoxes({}),
      form1099S(320000),
      saleFact({
        basis: 100000,
        sellingExpenses: 20000,
        use: "main_home",
        mainHome: qualifies,
      }),
    ]);
    expect(run.value("form-8949", "1.part2.row1_proceeds")).toBe(320000);
    expect(run.value("form-8949", "1.part2.row1_cost_basis")).toBe(100000);
    expect(run.value("form-8949", "1.part2.row1_adjustment_code")).toBe("EH");
    expect(run.value("form-8949", "1.part2.row1_adjustment_amount")).toBe(-220000);
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(0);
    expect(run.line("0.line.10_gain_loss")).toBe(0);
  });

  it("a main home's gain above $250,000 stays taxable", () => {
    const run = evaluate([
      withBoxes({}),
      form1099S(500000),
      saleFact({ basis: 200000, use: "main_home", mainHome: qualifies }),
    ]);
    expect(run.value("form-8949", "1.part2.row1_adjustment_code")).toBe("H");
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(50000);
    expect(run.value("form-1040", "line.7a")).toBe(50000);
  });

  it("a main home with its whole gain excluded and no Form 1099-S is not reported", () => {
    const run = evaluate([
      withBoxes({}),
      saleFact({
        form1099SKey: undefined,
        grossProceeds: 320000,
        basis: 100000,
        use: "main_home",
        mainHome: qualifies,
      }),
    ]);
    expect(run.files("form-8949")).toBe(false);
  });

  /* irs-1040sd-inst-2025::sec::capital-assets-held-for::b02, b03: code L, the loss in (g), -0- in (h). */
  it("a loss on a vacation home with a Form 1099-S is code L with (h) -0-", () => {
    const run = evaluate([
      withBoxes({}),
      form1099S(5000),
      saleFact({ basis: 6000, use: "personal" }),
    ]);
    expect(run.value("form-8949", "1.part2.row1_adjustment_code")).toBe("L");
    expect(run.value("form-8949", "1.part2.row1_adjustment_amount")).toBe(1000);
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(0);
  });

  it("a Form 1099-S that no fact names asks for its sale, and Schedule D waits", () => {
    const run = evaluate([withBoxes({}), form1099S(250000)]);
    expect(run.files("schedule-d")).toBe(true);
    expect(pendingInputs(run.result).pendingFacts).toContain(realEstateSaleKeyForForm(formKey));
    expect(run.field("schedule-d", "1.line.16_combined_gain_loss")).not.toMatchObject({
      unsupported: true,
    });
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
  });

  /* Pub. 523: no exclusion covers depreciation after May 6, 1997; line 19 does not take it yet. */
  it("a home's depreciation stays taxable, and Schedule D line 19 is a gap", () => {
    const run = evaluate([
      withBoxes({}),
      form1099S(500000),
      saleFact({
        basis: 200000,
        use: "main_home",
        mainHome: { ...qualifies, depreciationAfterMay1997: 10000 },
      }),
    ]);
    expect(run.value("form-8949", "1.part2.row1_adjustment_amount")).toBe(-250000);
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(50000);
    expect(run.field("schedule-d", "1.line.19_unrecaptured_sec1250_gain")).toMatchObject({
      unsupported: true,
    });
  });

  it("a main home sale with no answers to the exclusion waits on its own key", () => {
    const run = evaluate([withBoxes({}), form1099S(320000), saleFact({ use: "main_home" })]);
    expect(pendingInputs(run.result).pendingFacts).toContain(makeRealEstateSaleFactKey("main-st"));
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
  });
});
