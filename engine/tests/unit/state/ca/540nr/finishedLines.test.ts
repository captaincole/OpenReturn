/*
 * The Form 540NR lines finished last, on a whole return: the header answers,
 * line 6, the household credits (lines 51 to 55), the renter's credit (line
 * 61), lines 83, 84, 102 and 122, the contributions, the refund accounts and
 * Sides 5 and 6. The synthetic malind scenario (a part-year resident) is the
 * base; pritalle shows that a return with none of these answers does not change.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMENDED_RETURN_KEY,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_RENTERS_CREDIT_KEY,
  CA_RETURN_AMOUNT_KEYS,
  CA_RETURN_ELECTION_KEYS,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  makeCaContributionFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { malindScenario as base } from "../../../../scenarios/synthetic/malind/index.js";
import { pritalleScenario } from "../../../../scenarios/synthetic/pritalle/index.js";

/* The base return with facts replaced by key (undefined drops one) and decisions replaced (undefined drops one). */
function evaluate(facts: Record<string, unknown> = {}, decisions: Record<string, unknown> = {}) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in facts));
  const added: TaxFactRow[] = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category: base.facts.find((fact) => fact.key === key)?.category ?? "other",
      value,
    }));
  const decided: AIDecisionRow[] = [
    ...base.decisions.filter((row) => !(row.decisionKey in decisions)),
    ...Object.entries(decisions)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) =>
        decisionRow({
          userId: base.userId,
          taxYear: base.taxYear,
          key,
          decision: value,
          rationale: "test",
        }),
      ),
  ];
  const result = evaluateScenario({
    filing: { id: "form-540nr-finished-test", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: decided,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-540nr")?.fields.find((each) => each.fieldId === `form-540nr.${id}`)
      ?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (id: string) => {
    const found = field(id) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported ? found.reason : undefined;
  };
  return { result, value, gap, pending: pendingInputs(result) };
}

const HOUSEHOLD = { jointCustodyHeadOfHousehold: true, seniorHeadOfHousehold: true };
const RECORD = base.facts.find((fact) => fact.key === CA_RENTERS_CREDIT_KEY)!.value as Record<
  string,
  unknown
>;

describe("the base return (malind)", () => {
  it("lines 51 to 55, 61 and 62: $195 and $796 at .6923 make $686; the renter's credit is $40", () => {
    const run = evaluate();
    expect(run.value("1.line.51_joint_custody_hoh_credit")).toBe(195);
    expect(run.value("1.line.52_dependent_parent_credit")).toBeUndefined();
    expect(run.value("1.line.53_senior_hoh_credit")).toBe(796);
    expect(run.value("1.line.54_credit_percentage_whole_digit")).toBe("0");
    expect(run.value("1.line.54_credit_percentage_decimal_digits")).toBe("6923");
    expect(run.value("1.line.55_credit_amount")).toBe(686);
    expect(run.value("2.line.61_renters_credit")).toBe(40);
    expect(run.value("2.line.62_total_credits")).toBe(726);
    expect(run.value("2.line.63_tax_after_credits")).toBe(0);
  });
  it("nothing is pending", () => {
    const run = evaluate();
    expect(run.pending.pendingFacts).toEqual([]);
    expect(run.pending.pendingDecisions).toEqual([]);
  });
});

describe("lines 51 to 55", () => {
  it("dependent parent on a separate return: line 52 takes the same worksheet", () => {
    const run = evaluate(
      { [CA_HOUSEHOLD_CREDITS_KEY]: { dependentParent: true } },
      { "decisions.scope.filing_status": "married_filing_separately" },
    );
    expect(run.value("1.line.51_joint_custody_hoh_credit")).toBeUndefined();
    expect(typeof run.value("1.line.52_dependent_parent_credit")).toBe("number");
    expect(run.value("1.line.53_senior_hoh_credit")).toBeUndefined();
    expect(run.value("1.line.54_credit_percentage_decimal_digits")).toBeDefined();
  });
  it("both custody credits claimed: only line 51", () => {
    const run = evaluate(
      { [CA_HOUSEHOLD_CREDITS_KEY]: { jointCustodyHeadOfHousehold: true, dependentParent: true } },
      { "decisions.scope.filing_status": "married_filing_separately" },
    );
    expect(typeof run.value("1.line.51_joint_custody_hoh_credit")).toBe("number");
    expect(run.value("1.line.52_dependent_parent_credit")).toBeUndefined();
  });
  it("joint custody on a head of household return: no credit, and line 54 blank without another", () => {
    const run = evaluate(
      { [CA_HOUSEHOLD_CREDITS_KEY]: { jointCustodyHeadOfHousehold: true } },
      { "decisions.scope.filing_status": "head_of_household" },
    );
    expect(run.value("1.line.51_joint_custody_hoh_credit")).toBeUndefined();
    expect(run.value("1.line.54_credit_percentage_decimal_digits")).toBeUndefined();
    expect(run.value("1.line.55_credit_amount")).toBeUndefined();
  });
  it("Schedule P (540NR) completed: lines 51 to 54 blank, lines 55 and 61 take Section B1 column (b)", () => {
    const run = evaluate({}, { "decisions.scope.must_file_schedule_p_540nr": true });
    expect(run.value("1.line.51_joint_custody_hoh_credit")).toBeUndefined();
    expect(run.value("1.line.53_senior_hoh_credit")).toBeUndefined();
    expect(run.value("1.line.54_credit_percentage_decimal_digits")).toBeUndefined();
    // Lines 12 and 14 column (a): 135 and 551; column (b) stops at line 11's 449 of tax.
    expect(run.value("1.line.55_credit_amount")).toBe(135 + 314);
    // Line 15 column (a) is $40 (8 months); no tax is left for column (b).
    expect(run.value("2.line.61_renters_credit")).toBe(0);
    expect(run.value("2.line.62_total_credits")).toBe(449);
    expect(run.value("2.line.63_tax_after_credits")).toBe(0);
  });
  it("no household answer: lines 51 to 55 blank", () => {
    const run = evaluate({ [CA_HOUSEHOLD_CREDITS_KEY]: undefined });
    for (const line of [
      "51_joint_custody_hoh_credit",
      "53_senior_hoh_credit",
      "55_credit_amount",
    ]) {
      expect(run.value(`1.line.${line}`)).toBeUndefined();
    }
    expect(run.value("2.line.62_total_credits")).toBe(40);
  });
});

describe("line 61", () => {
  it("the months unstated: the record is asked, and lines 61 to 63 wait", () => {
    const run = evaluate({
      [CA_RENTERS_CREDIT_KEY]: { ...RECORD, californiaResidentRentalMonths: undefined },
    });
    expect(run.value("2.line.61_renters_credit")).toBeUndefined();
    expect(run.value("2.line.62_total_credits")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(CA_RENTERS_CREDIT_KEY);
  });
  it("five months as a resident: no credit", () => {
    const run = evaluate({
      [CA_RENTERS_CREDIT_KEY]: { ...RECORD, californiaResidentRentalMonths: 5 },
    });
    expect(run.value("2.line.61_renters_credit")).toBeUndefined();
    expect(run.value("2.line.62_total_credits")).toBe(686);
  });
  it("no record: no credit, nothing asked", () => {
    const run = evaluate({ [CA_RENTERS_CREDIT_KEY]: undefined });
    expect(run.value("2.line.61_renters_credit")).toBeUndefined();
    expect(run.pending.pendingFacts).not.toContain(CA_RENTERS_CREDIT_KEY);
  });
});

describe("line 6 and the header answers", () => {
  it("someone can claim her: line 6 checked and line 7 at 0, as on Form 540", () => {
    const run = evaluate({ [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: true });
    expect(run.value("0.line.6_claimed_as_dependent")).toBe(true);
    expect(run.value("0.line.7_personal_exemption_count")).toBe(0);
  });
  it("a suffix, an in-care-of line and a foreign address print as stated", () => {
    const run = evaluate({
      [RETURN_HEADER_KEYS.suffix]: "SR",
      [RETURN_HEADER_KEYS.additionalAddressInformation]: "C/O ROGUE MAIL",
      [RETURN_HEADER_KEYS.foreignAddress]: {
        country: "Canada",
        provinceStateCounty: "BC",
        postalCode: "V6B 1A1",
      },
    });
    expect(run.value("0.header.suffix")).toBe("SR");
    expect(run.value("0.header.additional_information")).toBe("C/O ROGUE MAIL");
    expect(run.value("0.header.foreign_country_name")).toBe("Canada");
    expect(run.value("0.header.foreign_province_state_county")).toBe("BC");
    expect(run.value("0.header.foreign_postal_code")).toBe("V6B 1A1");
  });
  it("blank by rule: the fiscal year month and the date signed", () => {
    const run = evaluate();
    expect(run.value("0.header.fiscal_year_end_month")).toBeUndefined();
    expect(run.value("5.signing.date_signed")).toBeUndefined();
    expect(run.gap("0.header.fiscal_year_end_month")).toBeUndefined();
  });
  it("the California status is the federal one: the box is unchecked", () => {
    expect(evaluate().value("0.header.ca_filing_status_differs_from_federal")).toBe(false);
  });
});

describe("an amended return (Schedule X files)", () => {
  it("checks the AMENDED box and enters 0 on line 102", () => {
    const run = evaluate(
      {
        [CA_AMENDED_RETURN_KEY]: {
          originalRefund: 400,
          paidWithOriginalReturn: 0,
          reasons: ["error_on_original_return"],
          explanation: "A corrected W-2.",
        },
      },
      { "decisions.scope.must_file_schedule_x": true },
    );
    expect(run.value("0.header.is_amended_return")).toBe(true);
    expect(run.value("2.line.102_applied_to_2026_estimated_tax")).toBe(0);
  });
});

describe("payments, refund and contributions", () => {
  it("line 83 adds Forms 592-B and 593", () => {
    const run = evaluate({ [CA_RETURN_AMOUNT_KEYS.withholding593]: 1200.4 });
    expect(run.value("2.line.83_withholding_592b_593")).toBe(1305);
    expect(run.value("2.line.88_total_payments")).toBe(1905);
  });
  it("line 84 is blank with no FTB 3541", () => {
    expect(evaluate().value("2.line.84_motion_picture_production_credit")).toBeUndefined();
  });
  it("line 102: the whole overpayment refunded leaves it blank; a stated amount above line 101 is capped", () => {
    const refunded = evaluate({}, { "decisions.refund.refund_full_overpayment_ca": true });
    expect(refunded.value("2.line.102_applied_to_2026_estimated_tax")).toBeUndefined();
    const capped = evaluate({ [CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax]: 900 });
    expect(capped.value("2.line.102_applied_to_2026_estimated_tax")).toBe(705);
  });
  it("line 102 unstated while the decision says apply some: asked", () => {
    const run = evaluate({ [CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax]: undefined });
    expect(run.pending.pendingFacts).toContain(CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax);
  });
  it("line 122 takes the stated interest and penalties, and line 125 falls by it", () => {
    const run = evaluate({ [CA_RETURN_AMOUNT_KEYS.interestAndPenalties]: 24 });
    expect(run.value("4.line.122_interest_and_late_penalties")).toBe(24);
    expect(run.value("4.line.125_refund_or_no_amount_due")).toBe(450);
  });
  it("code 400 is capped at $153 times line 38; under the cap the stated amount stands", () => {
    expect(evaluate().value("3.line.contrib_400_ca_seniors_special_fund")).toBe(106);
    const under = evaluate({ [makeCaContributionFactKey(400)]: 60 });
    expect(under.value("3.line.contrib_400_ca_seniors_special_fund")).toBe(60);
    expect(under.value("3.line.120_total_contributions")).toBe(85);
  });
  it("code 400 with no senior exemption on line 9: blank", () => {
    const run = evaluate({ "identity.dob": "03/05/1979" });
    expect(run.value("0.line.9_senior_exemption_count")).toBeUndefined();
    expect(run.value("3.line.contrib_400_ca_seniors_special_fund")).toBeUndefined();
    expect(run.value("3.line.120_total_contributions")).toBe(25);
  });
  it("another fund takes the stated amount, as on Form 540", () => {
    const run = evaluate({ [makeCaContributionFactKey(449)]: 12 });
    expect(run.value("3.line.contrib_449_parkinsons_disease_research_fund")).toBe(12);
    expect(run.value("3.line.120_total_contributions")).toBe(143);
  });
  it("the refund splits $300 and the rest", () => {
    const run = evaluate();
    expect(run.value("4.line.126_direct_deposit_amount")).toBe(300);
    expect(run.value("4.line.127_secondary_direct_deposit_amount")).toBe(174);
  });
});

describe("Sides 5 and 6", () => {
  it("the voter box and the health care Yes print as stated", () => {
    const run = evaluate({
      [CA_RETURN_ELECTION_KEYS.voterInformation]: true,
      [CA_RETURN_ELECTION_KEYS.healthCoverageInformation]: true,
    });
    expect(run.value("4.signing.voter_registration_info_request")).toBe(true);
    expect(run.value("4.signing.wants_health_care_coverage_info")).toBe("yes");
  });
  it("the designee declined: No, with no name", () => {
    const run = evaluate({ [CA_RETURN_ELECTION_KEYS.thirdPartyDesignee]: { authorized: false } });
    expect(run.value("5.signing.third_party_designee_authorized")).toBe("no");
    expect(run.value("5.signing.third_party_designee_name")).toBeUndefined();
  });
  it("no preparer stated: the block is blank", () => {
    const run = evaluate({ [RETURN_PREPARER_KEY]: undefined });
    expect(run.value("5.signing.preparer_name")).toBeUndefined();
    expect(run.value("5.signing.preparer_ptin")).toBeUndefined();
  });
});

describe("no answers: nothing changes", () => {
  it("pritalle's Form 540NR has no value on the finished lines", () => {
    const run = evaluateScenario({
      filing: { id: "pritalle", taxYear: pritalleScenario.taxYear },
      facts: pritalleScenario.facts,
      decisions: pritalleScenario.decisions,
      authEmail: null,
    });
    const fields = run.forms.get("form-540nr")?.fields ?? [];
    const finished = [
      "1.line.51_joint_custody_hoh_credit",
      "1.line.55_credit_amount",
      "2.line.61_renters_credit",
      "2.line.83_withholding_592b_593",
      "2.line.102_applied_to_2026_estimated_tax",
      "3.line.120_total_contributions",
      "4.line.122_interest_and_late_penalties",
      "4.line.126_direct_deposit_amount",
      "0.line.6_claimed_as_dependent",
      "0.header.is_amended_return",
    ];
    for (const line of finished) {
      const found = fields.find((each) => each.fieldId === `form-540nr.${line}`)?.result;
      expect(found?.ok ? found.value : undefined, line).toBeUndefined();
    }
  });
});
