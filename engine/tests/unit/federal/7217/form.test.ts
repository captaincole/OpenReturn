/*
 * Form 7217 on a whole return: who files, line 4 from the Partner's Basis
 * Worksheet, the K-1 path that takes column (e) back (line 8c), and the gaps.
 * The synthetic furyk scenario is the base; each test keeps the orchard K-1
 * and its March distribution, and changes one thing.
 */

import { describe, expect, it } from "vitest";
import {
  isPropertyDistributionFactKey,
  type DistributedProperty,
  type PartnershipK1FactValue,
  type PropertyDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { furykScenario as base } from "../../../scenarios/synthetic/furyk/index.js";

const TIMBER = "sierra-timber";
const ORCHARD_K1 = "k1.partnership.high-desert-orchard";

/* The orchard partnership alone: the timber K-1, its holding and its distribution taken out. */
const orchardOnly = base.facts.filter((fact) => !fact.key.includes(TIMBER));
const orchardDistribution = orchardOnly.find((fact) => isPropertyDistributionFactKey(fact.key))!;
const withoutDistribution = orchardOnly.filter((fact) => fact !== orchardDistribution);
const baseValue = orchardDistribution.value as PropertyDistributionFactValue;

const distribution = (value: Partial<PropertyDistributionFactValue>): TaxFactRow => ({
  ...orchardDistribution,
  value: { ...baseValue, ...value },
});

/* The orchard K-1 with other box 19 amounts. */
function orchardK1With(boxes: PartnershipK1FactValue["boxes"]): TaxFactRow[] {
  return withoutDistribution.map((fact) =>
    fact.key === ORCHARD_K1
      ? { ...fact, value: { ...(fact.value as PartnershipK1FactValue), boxes } }
      : fact,
  );
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7217-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && "unsupported" in found && found.unsupported === true;
  };
  return { files, field, value, isGap };
}

const LINE_4 = "0.line.4_partner_interest_adjusted_basis";
const LINE_7 = "0.line.7_gain_recognized";
const LINE_9 = "0.line.9_basis_reduced_by_cash";
const LINE_10 = "0.line.10_basis_allocated_to_property";
const SCHEDULE_E_41 = "1.line.41_total_income_or_loss";

describe("Form 7217 who files", () => {
  it("files for each distribution of property; Schedule E takes the K-1 with its code C", () => {
    const run = evaluate([...withoutDistribution, orchardDistribution]);
    expect(run.files("form-7217")).toBe(true);
    expect(run.value("form-7217", LINE_10)).toBe(32000);
    expect(run.value("schedule-e", SCHEDULE_E_41)).toBe(6000);
  });

  it("an explicit decision false still wins", () => {
    const run = evaluate(
      [...withoutDistribution, orchardDistribution],
      [...base.decisions, decision("decisions.scope.must_file_7217", false)],
    );
    expect(run.files("form-7217")).toBe(false);
  });

  it("does not file for marketable securities treated as money alone (who-must-file::b01)", () => {
    const securities: DistributedProperty = {
      description: "Listed shares",
      kind: "marketable_security",
      partnershipBasis: 2000,
      fairMarketValue: 3000,
    };
    const run = evaluate([...withoutDistribution, distribution({ properties: [securities] })]);
    expect(run.files("form-7217")).toBe(false);
  });
});

describe("No distribution fact: nothing changes", () => {
  it("a K-1 with cash only: Form 7217 does not file, and the return is as before", () => {
    const run = evaluate(
      orchardK1With([
        { box: "1", amount: 6000 },
        { box: "19", code: "A", amount: 4000 },
      ]),
    );
    expect(run.files("form-7217")).toBe(false);
    expect(run.value("schedule-e", SCHEDULE_E_41)).toBe(6000);
    expect(run.value("form-1040", "line.11a")).toBe(91000);
  });

  it("a K-1 with box 19 code C and no fact stays unsupported, as before", () => {
    const run = evaluate(withoutDistribution);
    expect(run.files("form-7217")).toBe(false);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });
});

describe("Form 7217 line 4 and the worksheet", () => {
  it("line 4 is the worksheet's line 7: the basis at the start plus the year's income", () => {
    expect(evaluate([...withoutDistribution, orchardDistribution]).value("form-7217", LINE_4)).toBe(
      36000,
    );
  });

  it("waits, blank, while the holding has no basis at the start", () => {
    const noHolding = withoutDistribution.filter((fact) => !fact.key.startsWith("k1.holding."));
    const run = evaluate([...noHolding, orchardDistribution]);
    expect(run.value("form-7217", LINE_4)).toBeUndefined();
    expect(run.isGap("form-7217", LINE_4)).toBe(false);
    expect(run.value("form-7217", "0.line.3_partnership_aggregate_basis")).toBe(36000);
  });

  it("waits while the K-1 it names is missing", () => {
    const run = evaluate([
      ...withoutDistribution,
      distribution({ k1Key: "k1.partnership.unknown" }),
    ]);
    expect(run.files("form-7217")).toBe(true);
    expect(run.value("form-7217", LINE_4)).toBeUndefined();
    expect(run.isGap("form-7217", LINE_4)).toBe(false);
  });
});

describe("Gains and gaps are never lost", () => {
  it("money above the basis: a gain on line 7, Yes on line 8, and the K-1 names the gain", () => {
    const facts = orchardK1With([
      { box: "1", amount: 6000 },
      { box: "19", code: "A", amount: 40000 },
      { box: "19", code: "C", amount: 36000 },
    ]);
    const run = evaluate([...facts, distribution({ money: 40000 })]);
    expect(run.value("form-7217", LINE_7)).toBe(4000);
    expect(run.value("form-7217", "0.line.8_us_tax_required_yes")).toBe(true);
    expect(run.value("form-7217", LINE_10)).toBe(0);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });

  it("a section 751(b) exchange makes lines 6 to 10 and column (e) a gap, and the K-1 too", () => {
    const run = evaluate([...withoutDistribution, distribution({ section751bSale: true })]);
    expect(run.value("form-7217", "0.line.2_section_751b_sale_yes")).toBe(true);
    expect(run.isGap("form-7217", LINE_9)).toBe(true);
    expect(run.isGap("form-7217", "1.part2.b_total_col_e")).toBe(true);
    expect(run.value("form-7217", LINE_4)).toBe(36000);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });

  it("marketable securities with the property: Form 7217 figures, the worksheet is a gap", () => {
    const securities: DistributedProperty = {
      description: "Listed shares",
      kind: "marketable_security",
      partnershipBasis: 1000,
      fairMarketValue: 1500,
    };
    const run = evaluate([
      ...withoutDistribution,
      distribution({ properties: [...baseValue.properties, securities] }),
    ]);
    expect(run.value("form-7217", "0.line.5b_marketable_securities_fmv")).toBe(1500);
    expect(run.value("form-7217", "0.line.5c_total_cash_and_securities")).toBe(5500);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });

  it("a section 731(c)(3)(B) reduction lowers line 5b; column (d) keeps the full value", () => {
    const securities: DistributedProperty = {
      description: "Listed shares",
      kind: "marketable_security",
      partnershipBasis: 1000,
      fairMarketValue: 1500,
      section731cReduction: 400,
    };
    const run = evaluate([
      ...withoutDistribution,
      distribution({ properties: [...baseValue.properties, securities] }),
    ]);
    expect(run.value("form-7217", "0.line.5b_marketable_securities_fmv")).toBe(1100);
    expect(run.value("form-7217", "0.line.5c_total_cash_and_securities")).toBe(5100);
    const row = baseValue.properties.length + 1;
    expect(run.value("form-7217", `1.part2.row${row}_fmv`)).toBe(1500);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });

  it("a liquidation that leaves basis on the worksheet (more cash on the K-1 than on line 5a) is a gap", () => {
    const facts = orchardK1With([
      { box: "1", amount: 6000 },
      { box: "19", code: "A", amount: 6000 },
      { box: "19", code: "C", amount: 36000 },
    ]);
    const run = evaluate([...facts, distribution({ completeLiquidation: true })]);
    expect(run.value("form-7217", LINE_10)).toBe(32000);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });

  it("a liquidation that matches the K-1 leaves no basis, and Schedule E computes", () => {
    const run = evaluate([...withoutDistribution, distribution({ completeLiquidation: true })]);
    expect(run.value("form-7217", "0.line.1_complete_liquidation_yes")).toBe(true);
    expect(run.value("form-7217", LINE_10)).toBe(32000);
    expect(run.value("form-7217", "1.part2.b_total_col_e")).toBe(32000);
    expect(run.value("schedule-e", SCHEDULE_E_41)).toBe(6000);
  });

  it("more than 30 properties: line A is a gap, line B still totals every property", () => {
    const many = Array.from({ length: 31 }, (_, index) => ({
      description: `Tool ${index + 1}`,
      kind: "other" as const,
      partnershipBasis: 100,
      fairMarketValue: 100,
    }));
    const run = evaluate([...withoutDistribution, distribution({ properties: many })]);
    expect(run.isGap("form-7217", "1.part2.a_attached_totals_col_b")).toBe(true);
    expect(run.value("form-7217", "1.part2.b_total_col_b")).toBe(3100);
    expect(run.value("form-7217", "1.part2.row30_partner_basis_after_732")).toBe(100);
  });
});

/*
 * Law audit 7217-F3: line 5a "includes deemed distributions of money under
 * section 752(b)" (irs-7217-inst-2025::sec::instructions-for-form-7217-12-2024-catalog-number-94871v::b02),
 * and gain is recognized to the extent money "exceeds the adjusted basis of
 * such partner's interest in the partnership immediately before the
 * distribution" (usc-26-2025::sec::s731::a).
 */
describe("A gain on the date of a distribution", () => {
  it("a deemed distribution above the basis on line 5a: line 7 holds a gain and the K-1 is a gap", () => {
    // No code A cash, and liabilities back to where they started: the worksheet's line 11b is 0.
    const facts = orchardK1With([
      { box: "1", amount: 6000 },
      { box: "19", code: "C", amount: 36000 },
    ]);
    const run = evaluate([...facts, distribution({ money: 40000 })]);
    expect(run.value("form-7217", LINE_7)).toBe(4000);
    expect(run.isGap("schedule-e", SCHEDULE_E_41)).toBe(true);
  });
});

/*
 * Law audit 7217-F2: line 4 is the basis "immediately before the distribution"
 * (irs-7217-inst-2025::sec::line-4::b01); only advances and draws count at
 * year end (cfr-26-2025::sec::s1.731-1::a-1-ii).
 */
describe("Money paid before the date of the distribution", () => {
  it("comes off line 4, and the property takes the rest of the basis", () => {
    // Code A: $6,000 in February and the $4,000 on line 5a. Basis $30,000 + $6,000 of income.
    const facts = orchardK1With([
      { box: "1", amount: 6000 },
      { box: "19", code: "A", amount: 10000 },
      { box: "19", code: "C", amount: 26000 },
    ]);
    const run = evaluate([...facts, distribution({ moneyBefore: 6000 })]);
    expect(run.value("form-7217", LINE_4)).toBe(30000);
    expect(run.value("form-7217", LINE_10)).toBe(26000);
    // Before the fix the February cash came after the property: $32,000 on line 10 and a $6,000 line 11b gap.
    expect(run.value("schedule-e", SCHEDULE_E_41)).toBe(6000);
  });
});
