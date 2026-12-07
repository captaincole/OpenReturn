/*
 * Schedule G-1 on a whole return: who files, one copy per arrangement, the
 * answers it waits for, and the lines the engine does not write. The
 * synthetic sammael scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { loadFromFixtures } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  makeCostSharingFactKey,
  makeForeignCorporationFactKey,
  type CostSharingArrangement,
  type CostSharingFactValue,
  type ForeignCorporationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5471ScheduleG1FilingInfo } from "../../../../src/federal/5471-schedule-g-1/filingInfo.js";
import { form5471ScheduleG1Spec as spec } from "../../../../src/federal/5471-schedule-g-1/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { aeldraScenario } from "../../../scenarios/synthetic/aeldra/index.js";
import { sammaelScenario as base } from "../../../scenarios/synthetic/sammael/index.js";

const FORM = "form-5471-schedule-g-1";
const SLUG = "brennock-vision-labs";
const MAIN = makeForeignCorporationFactKey(SLUG);
const PART = makeCostSharingFactKey(SLUG);
const corporation = base.facts.find((fact) => fact.key === MAIN)!
  .value as ForeignCorporationFactValue;
const costSharing = base.facts.find((fact) => fact.key === PART)!.value as CostSharingFactValue;
const first = costSharing.arrangements[0]!;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

/* The base facts with the corporation and its arrangements changed (null drops a fact). */
function factsWith(
  main: Partial<ForeignCorporationFactValue> | null,
  arrangements: CostSharingArrangement[] | null = costSharing.arrangements,
): TaxFactRow[] {
  return base.facts.flatMap((fact) => {
    if (fact.key === MAIN)
      return main === null ? [] : [{ ...fact, value: { ...corporation, ...main } }];
    if (fact.key === PART)
      return arrangements === null ? [] : [{ ...fact, value: { arrangements } }];
    return [fact];
  });
}

const withFirst = (change: Partial<CostSharingArrangement>) =>
  factsWith({}, [{ ...first, ...change }]);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "g-1-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.0.${id}`)?.result;
  const line = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (id: string) =>
    (field(id) as { ok: boolean; unsupported?: boolean } | undefined)?.ok === false;
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    line,
    isGap,
    missing: form?.missingInputs ?? [],
    info: result.filingInfo as Form5471ScheduleG1FilingInfo,
    result,
  };
}

describe("who files", () => {
  it("Schedule G question 7 Yes: one Schedule G-1 per arrangement", () => {
    const { files, info, missing } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(info.form5471ScheduleG1?.copies).toHaveLength(2);
    expect(spec.copies?.count(info)).toBe(2);
    expect(missing).toEqual([]);
  });

  it("question 7 No: no Schedule G-1, even with arrangements stated", () => {
    const facts = factsWith({
      otherInformation: { ...corporation.otherInformation!, costSharingArrangement: false },
    });
    expect(evaluate(facts).files).toBe(false);
  });

  it("no Form 5471 fact: no Schedule G-1", () => {
    expect(evaluate(factsWith(null)).files).toBe(false);
  });

  it("a Category 5b filer alone completes no Schedule G, so no Schedule G-1 (the chart, page 8)", () => {
    expect(evaluate(factsWith({ categories: ["5b"] })).files).toBe(false);
  });

  it("Schedule G not stated yet: the stated arrangements ask for the schedule", () => {
    expect(evaluate(factsWith({ otherInformation: undefined })).files).toBe(true);
    expect(evaluate(factsWith({ otherInformation: undefined }, null)).files).toBe(false);
  });

  it("the explicit decision wins, and Form 5471's own decision No takes the schedule off", () => {
    const no = decision("decisions.scope.must_file_5471_schedule_g_1", false);
    expect(evaluate(base.facts, [...base.decisions, no]).files).toBe(false);
    const parentNo = decision("decisions.scope.must_file_5471", false);
    expect(evaluate(base.facts, [...base.decisions, parentNo]).files).toBe(false);
  });

  it("aeldra's Form 5471 answers question 7 No: no Schedule G-1 and nothing to wait for", () => {
    const aeldra = evaluate(aeldraScenario.facts, aeldraScenario.decisions);
    expect(aeldra.files).toBe(false);
    expect(aeldra.missing).toEqual([]);
    expect(aeldra.info.form5471ScheduleG1).toBeUndefined();
  });
});

describe("the answers it waits for", () => {
  it("no arrangements stated: one copy with the header, blank lines, and the part fact missing", () => {
    const { files, line, missing, info } = evaluate(factsWith({}, null));
    expect(files).toBe(true);
    expect(info.form5471ScheduleG1?.copies).toHaveLength(1);
    expect(missing).toEqual([PART]);
    expect(line("header.foreign_corporation_name")).toBe("Brennock Vision Labs Limited");
    expect(line("header.filer_name")).toBe("Sammael Corveth");
    expect(line("line.4_share_anticipated_benefits")).toBeUndefined();
    expect(line("line.6a_stock_comp_deductions_filer")).toBeUndefined();
    expect(line("line.7a_intangible_development_costs")).toBeUndefined();
  });

  it("an empty list of arrangements waits the same way", () => {
    expect(evaluate(factsWith({}, [])).missing).toEqual([PART]);
  });

  it("a Yes on line 5a with no present value: line 5b is blank and the part fact is missing", () => {
    const { line, missing } = evaluate(withFirst({ platformContributionsPresentValue: undefined }));
    expect(line("line.5b_platform_contributions_present_value")).toBeUndefined();
    expect(missing).toEqual([PART]);
  });
});

describe("the lines", () => {
  it("prints the first arrangement: line 4 at the year-end share, 5b at that share, 7b at each period's share", () => {
    const { line } = evaluate(base.facts);
    expect(line("line.4_share_anticipated_benefits")).toBe("40");
    expect(line("line.5b_platform_contributions_present_value")).toBe(1100000);
    expect(line("line.5c_income_method")).toBe(true);
    expect(line("line.5c_acquisition_price_method")).toBeUndefined();
    expect(line("line.6a_stock_comp_deductions_filer")).toBe(0);
    expect(line("line.7a_intangible_development_costs")).toBe(2625501);
    expect(line("line.7b_costs_allocable_foreign_corp")).toBe(988200);
  });

  it("a No on line 5a leaves lines 5b and 5c blank, whatever is stated", () => {
    const { line } = evaluate(withFirst({ platformContributions: false }));
    expect(line("line.5a_platform_contributions_no")).toBe(true);
    expect(line("line.5a_platform_contributions_yes")).toBeUndefined();
    expect(line("line.5b_platform_contributions_present_value")).toBeUndefined();
    expect(line("line.5c_income_method")).toBeUndefined();
  });

  it("a statement for a present value that cannot be estimated makes line 5b a gap", () => {
    expect(
      evaluate(withFirst({ presentValueStatementAttached: true })).isGap(
        "line.5b_platform_contributions_present_value",
      ),
    ).toBe(true);
  });

  it("the stock-based compensation election makes line 6b a gap (its statement)", () => {
    expect(
      evaluate(withFirst({ stockCompensationElection: true })).isGap(
        "line.6b_stock_comp_deductions_csa",
      ),
    ).toBe(true);
  });

  it("a share above 100% makes lines 4, 5b and 7b gaps; 7a still adds", () => {
    const { isGap, line } = evaluate(
      withFirst({ periods: [{ rabSharePercentage: 140, intangibleDevelopmentCosts: 1000 }] }),
    );
    expect(isGap("line.4_share_anticipated_benefits")).toBe(true);
    expect(isGap("line.5b_platform_contributions_present_value")).toBe(true);
    expect(isGap("line.7b_costs_allocable_foreign_corp")).toBe(true);
    expect(line("line.7a_intangible_development_costs")).toBe(1000);
  });

  it("a description longer than four rows makes line 1 a gap", () => {
    const long = Array.from({ length: 80 }, () => "arrangement").join(" ");
    expect(evaluate(withFirst({ description: long })).isGap("line.1_csa_description_row_1")).toBe(
      true,
    );
  });

  it("line 5b guards differing mid-year RAB shares when no PCT-date or per-period share is stated, and uses PCT-date or per-period shares when stated (5471-schedule-g-1-F2)", () => {
    const differingNoPctShare = withFirst({
      periods: [
        { rabSharePercentage: 30, intangibleDevelopmentCosts: 500000 },
        { rabSharePercentage: 50, intangibleDevelopmentCosts: 500000 },
      ],
      platformContributions: true,
      platformContributionsPresentValue: 1000000,
      platformContributionsRabSharePercentage: undefined,
    });
    expect(
      evaluate(differingNoPctShare).isGap("line.5b_platform_contributions_present_value"),
    ).toBe(true);

    const withPctDateShare = withFirst({
      periods: [
        { rabSharePercentage: 30, intangibleDevelopmentCosts: 500000 },
        { rabSharePercentage: 50, intangibleDevelopmentCosts: 500000 },
      ],
      platformContributions: true,
      platformContributionsPresentValue: 1000000,
      platformContributionsRabSharePercentage: 30,
    });
    expect(evaluate(withPctDateShare).line("line.5b_platform_contributions_present_value")).toBe(
      300000,
    );

    const withPerPeriod = withFirst({
      periods: [
        {
          rabSharePercentage: 30,
          intangibleDevelopmentCosts: 500000,
          platformContributionsPresentValue: 1000000,
        },
        {
          rabSharePercentage: 50,
          intangibleDevelopmentCosts: 500000,
          platformContributionsPresentValue: 400000,
        },
      ],
      platformContributions: true,
      platformContributionsPresentValue: undefined,
      platformContributionsRabSharePercentage: undefined,
    });
    expect(evaluate(withPerPeriod).line("line.5b_platform_contributions_present_value")).toBe(
      500000,
    );
  });
});

describe("the second copy", () => {
  it("prints the second arrangement with the same header", async () => {
    const { result, info } = evaluate(base.facts);
    spec.register?.();
    const catalog = await loadFromFixtures([catalogPath(spec)]);
    const ctx = {
      taxYear: base.taxYear,
      facts: makeFactsView(base.facts),
      decisions: makeDecisionsView(base.decisions),
      filingInfo: spec.copies?.select(result.filingInfo, 1),
    };
    const form = evaluateForm(FORM, ctx, catalog);
    const value = (id: string) => {
      const found = form.fields.find((each) => each.fieldId === `${FORM}.0.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    expect(info.form5471ScheduleG1?.copies[1]?.arrangement?.becameParticipant).toBe(true);
    expect(value("header.foreign_corporation_ein")).toBe("98-0175471");
    expect(value("line.2_became_participant_yes")).toBe(true);
    expect(value("line.3_csa_before_2009_yes")).toBe(true);
    expect(value("line.4_share_anticipated_benefits")).toBe("20");
    expect(value("line.5a_platform_contributions_no")).toBe(true);
    expect(value("line.6c_unidentified_stock_comp_yes")).toBe(true);
    expect(value("line.7a_intangible_development_costs")).toBe(612000);
    expect(value("line.7b_costs_allocable_foreign_corp")).toBe(122400);
  });
});
