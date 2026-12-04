/*
 * FTB 3521 on a whole return: who files, what it asks, line 12a with and
 * without Schedule P (540), the gaps, the tables, and "no facts, nothing
 * changes". The synthetic gitara and tiana scenarios are the base; kiruna and
 * leonin state the credit the old way, as FTB 3801-CR facts.
 */

import { describe, expect, it } from "vitest";
import {
  CA_LOW_INCOME_HOUSING_KEYS,
  isCaLowIncomeHousingBuildingFactKey,
  isCaLowIncomeHousingPassThroughFactKey,
  makeCaLowIncomeHousingPassThroughFactKey,
  makeCaPassiveCreditFactKey,
  RENTAL_KEYS,
  type CaLowIncomeHousingPassThroughFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { gitaraScenario as gitara } from "../../../../scenarios/synthetic/gitara/index.js";
import { kirunaScenario } from "../../../../scenarios/synthetic/kiruna/index.js";
import { leoninScenario } from "../../../../scenarios/synthetic/leonin/index.js";
import { tianaScenario as tiana } from "../../../../scenarios/synthetic/tiana/index.js";
import type { Scenario } from "../../../../types.js";

const row = (scenario: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const replacing = (facts: TaxFactRow[], replacement: TaxFactRow) => [
  ...facts.filter((fact) => fact.key !== replacement.key),
  replacement,
];

const withDecision = (scenario: Scenario, key: string, value: unknown): AIDecisionRow[] => [
  ...scenario.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "t",
  }),
];

const isHousingKey = (key: string) =>
  key === CA_LOW_INCOME_HOUSING_KEYS.carryover ||
  key === RENTAL_KEYS.realEstateProfessional ||
  isCaLowIncomeHousingBuildingFactKey(key) ||
  isCaLowIncomeHousingPassThroughFactKey(key);

function evaluate(scenario: Scenario, facts = scenario.facts, decisions = scenario.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3521-test", taxYear: scenario.taxYear },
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
  const reason = (formId: string, id: string) => {
    const found = field(formId, id) as { ok: boolean; reason?: string } | undefined;
    return found?.ok === false ? (found.reason ?? "") : "";
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const missing = result.forms.get("form-3521")?.missingInputs ?? [];
  const missing3801Cr = result.forms.get("form-3801-cr")?.missingInputs ?? [];
  const ftb3521 = (id: string) => value("form-3521", id);
  return { field, value, reason, files, missing, missing3801Cr, ftb3521 };
}

const passThrough = (
  scenario: Scenario,
  slug: string,
  value: Partial<CaLowIncomeHousingPassThroughFactValue>,
) => row(scenario, "state_local_tax", makeCaLowIncomeHousingPassThroughFactKey(slug), value);

describe("no facts, nothing changes", () => {
  it("does not file for the credit stated as FTB 3801-CR facts (kiruna, leonin)", () => {
    for (const scenario of [kirunaScenario, leoninScenario]) {
      const run = evaluate(scenario);
      expect(run.files("form-3521")).toBe(false);
      expect(run.value("form-3801-cr", "1.line.17_passive_activity_credits_allowed")).toBe(
        scenario.forms.find((form) => form.formId === "form-3801-cr")?.expected.engineFields[
          "form-3801-cr.1.line.17_passive_activity_credits_allowed"
        ],
      );
    }
  });

  it("without its facts gitara files no FTB 3521, and FTB 3801-CR has no housing credit", () => {
    const run = evaluate(
      gitara,
      gitara.facts.filter((fact) => !isHousingKey(fact.key)),
    );
    expect(run.files("form-3521")).toBe(false);
    expect(run.files("form-3801-cr")).toBe(false);
    // Two credits are left, so Schedule P (540) does not attach and lines 43 and 44 take them.
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("form-540", "line.43_credit_code")).toBe("235");
    expect(run.value("form-540", "line.44_credit_code")).toBe("213");
  });
});

describe("who files", () => {
  it("a carryover alone files the form, and line 12a takes it", () => {
    const facts = [
      ...tiana.facts.filter((fact) => !isHousingKey(fact.key)),
      row(tiana, "other", CA_LOW_INCOME_HOUSING_KEYS.carryover, 1200),
    ];
    const run = evaluate(tiana, facts);
    expect(run.files("form-3521")).toBe(true);
    expect(run.ftb3521("0.line.4_current_year_housing_credit")).toBe(0);
    expect(run.ftb3521("0.line.11_total_available_credit")).toBe(1200);
    expect(run.ftb3521("1.line.12a_credit_claimed")).toBe(1200);
    expect(run.value("form-540", "line.43_credit_code")).toBe("172");
  });

  it("a K-1 credit of 0 and a carryover of 0 do not file it", () => {
    const facts = [
      ...tiana.facts.filter((fact) => !isHousingKey(fact.key)),
      row(tiana, "other", CA_LOW_INCOME_HOUSING_KEYS.carryover, 0),
      passThrough(tiana, "zero", { entityType: "partnership", credit: 0 }),
    ];
    expect(evaluate(tiana, facts).files("form-3521")).toBe(false);
  });

  it("the decision false keeps the credit off the return and off FTB 3801-CR", () => {
    const run = evaluate(
      gitara,
      gitara.facts,
      withDecision(gitara, "decisions.scope.must_file_3521", false),
    );
    expect(run.files("form-3521")).toBe(false);
    expect(run.files("form-3801-cr")).toBe(false);
  });

  // 3801-cr-F2: section 469(c)(7) does not apply in California, so the professional answer is not asked.
  it("asks for the carryover, not the real estate professional answer", () => {
    const facts = gitara.facts.filter(
      (fact) =>
        fact.key !== CA_LOW_INCOME_HOUSING_KEYS.carryover &&
        fact.key !== RENTAL_KEYS.realEstateProfessional,
    );
    const run = evaluate(gitara, facts);
    expect(run.missing).toContain(CA_LOW_INCOME_HOUSING_KEYS.carryover);
    expect(run.missing).not.toContain(RENTAL_KEYS.realEstateProfessional);
    expect(run.ftb3521("0.line.5_credit_from_passive_activities")).toBe(
      evaluate(gitara).ftb3521("0.line.5_credit_from_passive_activities"),
    );
    expect(run.ftb3521("0.line.8_credit_carryover_prior_year")).toBeUndefined();
  });

  it("asks for a K-1 row that is not complete", () => {
    const facts = [
      ...tiana.facts,
      passThrough(tiana, "half", { entityType: "partnership", credit: 900 }),
    ];
    expect(evaluate(tiana, facts).missing).toContain(
      makeCaLowIncomeHousingPassThroughFactKey("half"),
    );
  });
});

describe("the credit (gitara)", () => {
  const run = evaluate(gitara);

  it("line 4 is lines 2 and 3; line 5 is the passive part; line 6 the rest", () => {
    const line2 = run.ftb3521("0.line.2_current_year_credit") as number;
    const line3 = run.ftb3521("0.line.3_total_pass_through_credit") as number;
    const line4 = run.ftb3521("0.line.4_current_year_housing_credit") as number;
    const line5 = run.ftb3521("0.line.5_credit_from_passive_activities") as number;
    expect(line4).toBe(line2 + line3);
    expect(run.ftb3521("0.line.6_line_4_minus_line_5")).toBe(line4 - line5);
  });

  it("FTB 3801-CR takes line 5 as its low-income housing credits, and line 7 is what it allows", () => {
    expect(run.value("form-3801-cr", "0.line.3a_housing_post_1989_credits")).toBe(
      run.ftb3521("0.line.5_credit_from_passive_activities"),
    );
    expect(run.ftb3521("0.line.7_allowable_passive_credit")).toBe(
      run.value("form-3801-cr", "1.line.17_passive_activity_credits_allowed"),
    );
  });

  it("Schedule P (540) column (a) is line 11, column (b) is line 12a, column (d) is line 13", () => {
    expect(run.value("schedule-p", "3.part3.18_credit_code")).toBe("172");
    expect(run.value("schedule-p", "3.part3.18_credit_amount_col_a")).toBe(
      run.ftb3521("0.line.11_total_available_credit"),
    );
    expect(run.value("schedule-p", "3.part3.18_credit_used_col_b")).toBe(
      run.ftb3521("1.line.12a_credit_claimed"),
    );
    expect(run.value("schedule-p", "3.part3.18_credit_carryover_col_d")).toBe(
      run.ftb3521("1.line.13_credit_carryover_future_years"),
    );
  });

  it("line 12a is never more than line 11 or the tax left", () => {
    const claimed = run.ftb3521("1.line.12a_credit_claimed") as number;
    expect(claimed).toBeLessThanOrEqual(run.ftb3521("0.line.11_total_available_credit") as number);
    expect(claimed).toBe(run.value("schedule-p", "3.part3.17_tax_balance_col_c"));
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });
});

describe("without Schedule P (540) (tiana)", () => {
  it("line 12a is the credit up to the tax, and line 13 carries the rest", () => {
    const facts = replacing(
      tiana.facts,
      row(tiana, "other", CA_LOW_INCOME_HOUSING_KEYS.carryover, 20000),
    );
    const run = evaluate(tiana, facts);
    const tax = run.value("form-540", "line.35_total_tax_after_credits") as number;
    expect(run.ftb3521("0.line.11_total_available_credit")).toBe(22500);
    expect(run.ftb3521("1.line.12a_credit_claimed")).toBe(tax);
    expect(run.ftb3521("1.line.13_credit_carryover_future_years")).toBe(22500 - tax);
    expect(run.value("form-540", "line.43_credit_amount")).toBe(tax);
  });
});

describe("gaps", () => {
  it("a 2025 code 172 credit also stated on FTB 3801-CR is stated twice", () => {
    const stated = row(gitara, "other", makeCaPassiveCreditFactKey("old-way"), {
      creditCode: "172",
      column: "current",
      amount: 1000,
      activity: { name: "Old Way LP", rentalRealEstate: true, before1990: false },
    });
    const run = evaluate(gitara, [...gitara.facts, stated]);
    expect(run.reason("form-3521", "0.line.5_credit_from_passive_activities")).toContain("stated");
    expect(run.reason("form-3521", "1.line.12a_credit_claimed")).toContain("stated");
    expect(run.reason("form-540", "line.45_schedule_p_credits")).toContain("stated");
    // 3801-cr-F2: FTB 3801-CR does not total its credits without FTB 3521's.
    expect(run.field("form-3801-cr", "0.line.5_total_passive_credits")).toMatchObject({
      unsupported: true,
    });
    expect(run.reason("form-3801-cr", "0.line.5_total_passive_credits")).toContain("stated");
  });

  /*
   * 3801-cr-F2: while FTB 3521 line 5 waits for a K-1 row's passive answer,
   * FTB 3801-CR (filed for another passive credit) waits too and asks for it,
   * instead of totaling the other credit alone.
   */
  it("FTB 3801-CR waits while FTB 3521 line 5 waits", () => {
    const k1 = passThrough(gitara, "open-row", { entityType: "partnership", credit: 900 });
    const other = row(gitara, "other", makeCaPassiveCreditFactKey("other"), {
      creditCode: "183",
      column: "current",
      amount: 500,
      activity: { name: "Other LP", rentalRealEstate: false },
    });
    const run = evaluate(gitara, [...gitara.facts, k1, other]);
    expect(run.files("form-3801-cr")).toBe(true);
    expect(run.value("form-3801-cr", "0.line.5_total_passive_credits")).toBeUndefined();
    expect(run.missing3801Cr).toContain(k1.key);
  });

  /*
   * 3801-cr-F2: "California did not conform to this provision. For California
   * purposes, all rental activities are treated as passive activities"
   * (ca-3801cr-inst-2025::sec::material-participation-in-real-property-business-irc-section-469-c-7::b01;
   * ca-rtc-2025::sec::s17561::a). A real estate professional's building is
   * passive: line 5 holds its credit and FTB 3801-CR limits it.
   */
  it("a real estate professional's building is still passive for California", () => {
    const facts = replacing(
      gitara.facts,
      row(gitara, "rental", RENTAL_KEYS.realEstateProfessional, true),
    );
    const run = evaluate(gitara, facts);
    const before = evaluate(gitara);
    expect(run.ftb3521("0.line.5_credit_from_passive_activities")).toBe(
      before.ftb3521("0.line.5_credit_from_passive_activities"),
    );
    expect(run.ftb3521("0.line.5_credit_from_passive_activities")).toBeGreaterThan(0);
    expect(run.files("form-3801-cr")).toBe(true);
    expect(run.ftb3521("0.line.4_current_year_housing_credit")).toBe(57600);
  });

  it("a credit through a disregarded single member LLC leaves line 12a unknown", () => {
    const smllc = passThrough(tiana, "rosswell-trust", {
      ...(tiana.facts.find((fact) => isCaLowIncomeHousingPassThroughFactKey(fact.key))
        ?.value as CaLowIncomeHousingPassThroughFactValue),
      throughDisregardedSmllc: true,
    });
    const run = evaluate(tiana, replacing(tiana.facts, smllc));
    expect(run.ftb3521("0.line.11_total_available_credit")).toBe(5500);
    expect(run.reason("form-3521", "1.line.12a_credit_claimed")).toContain("disregarded");
  });
});

describe("the tables", () => {
  it("two K-1s of one kind: column (d) holds their total, columns (a) to (c) a gap", () => {
    const second = passThrough(tiana, "second-trust", {
      entityType: "estate_or_trust",
      entityName: "Second Trust",
      entityId: "94-0000001",
      buildingIdentificationNumber: "CA-24-00001",
      credit: 499.5,
      passive: false,
    });
    const run = evaluate(tiana, [...tiana.facts, second]);
    expect(run.ftb3521("0.line.3_beneficiary_credit_amount_col_d")).toBe(3000);
    expect(run.reason("form-3521", "0.line.3_beneficiary_entity_name_col_a")).toContain("schedule");
    expect(run.reason("form-3521", "0.header.building_identification_number")).toContain("list");
  });

  it("rounds each K-1 before line 3 adds them (decision A166)", () => {
    const k1 = (slug: string) =>
      passThrough(tiana, slug, {
        entityType: "partnership",
        entityName: `Partnership ${slug}`,
        entityId: "202400000001",
        buildingIdentificationNumber: "CA-24-00002",
        credit: 600.4,
        passive: false,
      });
    const run = evaluate(tiana, [...tiana.facts, k1("one"), k1("two")]);
    expect(run.ftb3521("0.line.3_partner_credit_amount_col_d")).toBe(1200);
    expect(run.ftb3521("0.line.3_total_pass_through_credit")).toBe(3700);
  });

  it("one building behind the credit prints its BIN in the header", () => {
    expect(evaluate(tiana).ftb3521("0.header.building_identification_number")).toBe("CA-21-06618");
  });

  it("a building with no decrease: line 1 No, no Part III, the smaller stated amount on line 2", () => {
    const building = row(tiana, "rental", "ca_low_income_housing_building.old-mill", {
      buildingIdentificationNumber: "CA-88-00012",
      placedInService: "1988-09",
      certificateCredit: 9000,
      taxpayerCertificationCredit: 8000,
      eligibleBasisDecreased: false,
    });
    const professional = row(tiana, "rental", RENTAL_KEYS.realEstateProfessional, false);
    const run = evaluate(tiana, [...tiana.facts, building, professional]);
    expect(run.ftb3521("0.line.1_eligible_basis_decreased")).toBe("no");
    expect(run.ftb3521("0.line.2_current_year_credit")).toBe(8000);
    expect(run.ftb3521("1.line.16_eligible_basis_col_a")).toBeUndefined();
    // Placed in service before 1990: FTB 3801-CR Worksheet 2, line 2a.
    expect(run.value("form-3801-cr", "0.line.2a_housing_pre_1990_credits")).toBe(8000);
    expect(run.ftb3521("0.line.5_credit_from_passive_activities")).toBe(8000);
  });

  it("line 1 is Yes with a decreased basis, and blank with no building of the taxpayer's own", () => {
    expect(evaluate(gitara).ftb3521("0.line.1_eligible_basis_decreased")).toBe("yes");
    expect(evaluate(tiana).ftb3521("0.line.1_eligible_basis_decreased")).toBeUndefined();
  });
});
