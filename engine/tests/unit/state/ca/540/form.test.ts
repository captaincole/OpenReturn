/*
 * Form 540 on a whole return, for the lines finished last: the synthetic
 * jarna scenario is the base, changed one answer at a time. Block ids are in
 * ca-540-inst-2025::sec:: unless named.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_RETURN_AMOUNT_KEYS,
  CA_RETURN_ELECTION_KEYS,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  SPOUSE_KEYS,
  makeCaContributionFactKey,
  makeCaRefundDepositFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { alexScenario } from "../../../../scenarios/alex/index.js";
import { jordanScenario } from "../../../../scenarios/jordan/index.js";
import { jarnaScenario as base } from "../../../../scenarios/synthetic/jarna/index.js";
import { zaidaScenario } from "../../../../scenarios/synthetic/zaida/index.js";
import { tcbCa002Scenario } from "../../../../scenarios/tcb-ca-002/index.js";
import type { Scenario } from "../../../../types.js";

const DESIGN_W2 = makeW2FactKey("fogline-design");
const TRANSIT_W2 = makeW2FactKey("bayline-transit");

const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;
const added = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...factOf(DESIGN_W2),
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base facts with `replace` swapped in by key, `add` appended and `drop` removed. */
function factsWith(
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
  drop: string[] = [],
): TaxFactRow[] {
  return [
    ...base.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

function evaluate(
  facts: TaxFactRow[] = base.facts,
  extra: AIDecisionRow[] = [],
  scenario: Scenario = base,
) {
  const decisions = [
    ...scenario.decisions.filter(
      (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
    ),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-test", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-540")?.fields.find((each) => each.fieldId === `form-540.${id}`)?.result;
  const line = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const pending = pendingInputs(result);
  return { line, gap, pending: [...pending.pendingDecisions, ...pending.pendingFacts], result };
}

const withoutWithholding = (w2: string) => ({ ...(factOf(w2).value as W2FactValue), box17: 0 });

describe("jarna: the lines finished last", () => {
  const run = evaluate();

  it("files with nothing pending", () => {
    expect(run.pending).toEqual([]);
  });

  it("line 46: $120 renter's credit for a joint return at $91,800", () => {
    expect(run.line("line.17_ca_agi")).toBe(91_800);
    expect(run.line("line.46_renters_credit")).toBe(120);
    expect(run.line("line.47_total_credits")).toBe(120);
    expect(run.line("line.48_tax_after_credits")).toBe(1_638 - 120);
  });

  it("line 73 is the Form 592-B withholding; line 78 adds it", () => {
    expect(run.line("line.73_withholding_592b_593")).toBe(126);
    expect(run.line("line.78_total_payments")).toBe(3_400 + 126);
  });

  it("line 91 takes the lookup table's $9 for $90,000 to $99,999", () => {
    expect(run.line("line.91_use_tax")).toBe(9);
    expect(run.line("line.94_use_tax_balance")).toBeUndefined();
  });

  it("lines 98 to 115: $200 to 2026, $230 of contributions, $1,569 refunded", () => {
    expect(run.line("line.97_overpaid_tax")).toBe(1_999);
    expect(run.line("line.98_applied_to_2026_estimated_tax")).toBe(200);
    expect(run.line("line.99_overpaid_tax_available")).toBe(1_799);
    expect(run.line("line.110_total_contributions")).toBe(230);
    expect(run.line("line.111_amount_you_owe")).toBeUndefined();
    expect(run.line("line.115_refund_or_no_amount_due")).toBe(1_569);
  });

  it("lines 116 and 117 split the refund: $500 to checking, the rest to savings", () => {
    expect(run.line("line.116_direct_deposit_amount")).toBe(500);
    expect(run.line("line.116_account_type_checking")).toBe(true);
    expect(run.line("line.116_account_type_savings")).toBeUndefined();
    expect(run.line("line.117_secondary_direct_deposit_amount")).toBe(1_069);
    expect(run.line("line.117_secondary_account_type_savings")).toBe(true);
  });

  it("blank by rule: the fiscal year month and the date signed", () => {
    expect(run.line("header.fiscal_year_end_month")).toBeUndefined();
    expect(run.line("signing.date_signed")).toBeUndefined();
    expect(run.gap("header.fiscal_year_end_month")).toBe(false);
  });
});

describe("line 94 and line 111 when the use tax is more than the payments", () => {
  const run = evaluate(
    factsWith(
      { [DESIGN_W2]: withoutWithholding(DESIGN_W2), [TRANSIT_W2]: withoutWithholding(TRANSIT_W2) },
      [],
      [CA_RETURN_AMOUNT_KEYS.withholding592B],
    ),
  );

  it("line 94 is line 91 less line 78; line 111 adds lines 94, 100 and 110", () => {
    expect(run.line("line.78_total_payments")).toBe(0);
    expect(run.line("line.93_payments_balance")).toBe(0);
    expect(run.line("line.94_use_tax_balance")).toBe(9);
    expect(run.line("line.100_tax_due")).toBe(1_518);
    expect(run.line("line.98_applied_to_2026_estimated_tax")).toBeUndefined();
    expect(run.line("line.111_amount_you_owe")).toBe(9 + 1_518 + 230);
    expect(run.line("line.114_total_amount_due")).toBe(9 + 1_518 + 230);
    expect(run.line("line.116_direct_deposit_amount")).toBeUndefined();
  });
});

describe("contributions above the overpayment", () => {
  const run = evaluate(factsWith({ [makeCaContributionFactKey(423)]: 5_000 }));

  it("line 111 is line 110 less line 99, and nothing is refunded", () => {
    expect(run.line("line.110_total_contributions")).toBe(5_035);
    expect(run.line("line.111_amount_you_owe")).toBe(5_035 - 1_799);
    expect(run.line("line.114_total_amount_due")).toBe(5_035 - 1_799);
    expect(run.line("line.115_refund_or_no_amount_due")).toBe(0);
    expect(run.line("line.116_direct_deposit_amount")).toBeUndefined();
  });
});

describe("line 112, interest and penalties", () => {
  it("a stated amount comes off the refund (line-115-refund-or-no-amount-due::b01)", () => {
    const run = evaluate(factsWith({}, [added(CA_RETURN_AMOUNT_KEYS.interestAndPenalties, 37.4)]));
    expect(run.line("line.112_interest_and_late_penalties")).toBe(37);
    expect(run.line("line.115_refund_or_no_amount_due")).toBe(1_799 - 230 - 37);
  });

  it("blank when none is stated: the FTB bills it", () => {
    expect(evaluate().line("line.112_interest_and_late_penalties")).toBeUndefined();
  });
});

describe("line 113's FTB 5805 box", () => {
  it("is checked when FTB 5805 line 13 holds a penalty (jordan)", () => {
    const run = evaluate(jordanScenario.facts, [], jordanScenario);
    expect(run.line("line.112_ftb_5805_attached")).toBe(true);
    expect(run.line("line.113_underpayment_estimated_tax")).toBe(46);
  });

  it("is blank when it does not", () => {
    expect(evaluate().line("line.112_ftb_5805_attached")).toBeUndefined();
  });
});

describe("an amended return (Schedule X files)", () => {
  const deposit = {
    ...factOf(makeCaRefundDepositFactKey(1)),
    userId: zaidaScenario.userId,
    value: { routingNumber: "111222333", accountNumber: "9", accountType: "savings" },
  };
  const run = evaluate([...zaidaScenario.facts, deposit], [], zaidaScenario);

  it("checks the AMENDED box", () => {
    expect(run.line("header.is_amended_return")).toBe(true);
  });

  it("deposits Schedule X line 11, not line 115 (line-116-and-line-117-direct-deposit-of-refund::b02)", () => {
    expect(run.line("line.115_refund_or_no_amount_due")).toBe(1_365);
    expect(run.line("line.116_direct_deposit_amount")).toBe(600);
    expect(run.line("line.116_account_type_savings")).toBe(true);
  });

  it("leaves line 98 blank: the amount goes on Schedule X line 10", () => {
    const applying = evaluate(
      [
        ...zaidaScenario.facts,
        { ...deposit, key: CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax, value: 100 },
      ],
      [decision("decisions.refund.refund_full_overpayment_ca", false)],
      zaidaScenario,
    );
    expect(applying.line("line.98_applied_to_2026_estimated_tax")).toBeUndefined();
  });
});

describe("line 98", () => {
  it("is never more than line 97", () => {
    const run = evaluate(factsWith({ [CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax]: 5_000 }));
    expect(run.line("line.98_applied_to_2026_estimated_tax")).toBe(1_999);
    expect(run.line("line.99_overpaid_tax_available")).toBe(0);
  });

  it("is asked when the overpayment is not all refunded", () => {
    const run = evaluate(factsWith({}, [], [CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax]));
    expect(run.pending).toContain(CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax);
    expect(run.line("line.98_applied_to_2026_estimated_tax")).toBeUndefined();
  });

  it("is blank when the whole overpayment is refunded", () => {
    const run = evaluate(base.facts, [
      decision("decisions.refund.refund_full_overpayment_ca", true),
    ]);
    expect(run.line("line.98_applied_to_2026_estimated_tax")).toBeUndefined();
    expect(run.line("line.99_overpaid_tax_available")).toBe(1_999);
  });
});

describe("line 6: someone can claim the filers as dependents", () => {
  const low = (w2: string, wages: number) => ({
    ...(factOf(w2).value as W2FactValue),
    box1: wages,
    box3: wages,
    box5: wages,
    box16: wages,
  });
  const lowFacts = (taxpayer: boolean, spouse: boolean) =>
    factsWith({
      [DESIGN_W2]: low(DESIGN_W2, 4_000),
      [TRANSIT_W2]: low(TRANSIT_W2, 3_000),
      [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: taxpayer,
      [CA_DEPENDENT_OF_ANOTHER_KEYS.spouse]: spouse,
      [CA_RENTERS_CREDIT_KEY]: { paidRentHalfYear: false },
    });

  it("both: the box is checked, line 7 is 0 and line 18 is the worksheet's", () => {
    const run = evaluate(lowFacts(true, true));
    expect(run.line("header.claimed_as_dependent")).toBe(true);
    expect(run.line("line.7_personal_exemption_count")).toBe(0);
    expect(run.line("line.7_personal_exemption_amount")).toBe(0);
    // Earned income $7,000 plus $450 (the federal worksheet's line 2), under $11,412.
    expect(run.line("line.18_deductions")).toBe(7_450);
  });

  it("one spouse: line 7 is 1", () => {
    const run = evaluate(lowFacts(false, true));
    expect(run.line("header.claimed_as_dependent")).toBe(true);
    expect(run.line("line.7_personal_exemption_count")).toBe(1);
    expect(run.line("line.7_personal_exemption_amount")).toBe(153);
  });

  it("not stated: the box is blank and lines 7 and 18 take the full amounts", () => {
    const run = evaluate(
      factsWith(
        {},
        [],
        [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse],
      ),
    );
    expect(run.line("header.claimed_as_dependent")).toBeUndefined();
    expect(run.line("line.7_personal_exemption_count")).toBe(2);
    expect(run.line("line.18_deductions")).toBe(11_412);
  });

  it("a single filer someone can claim: line 7 is 0 and line 18 is $4,000 + $450, not $5,706", () => {
    const run = evaluate(
      factsWith(
        {
          [DESIGN_W2]: low(DESIGN_W2, 4_000),
          [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: true,
          [CA_RENTERS_CREDIT_KEY]: { paidRentHalfYear: false },
        },
        [],
        [TRANSIT_W2, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse],
      ),
      [decision("decisions.scope.filing_status", "single")],
    );
    expect(run.line("header.claimed_as_dependent")).toBe(true);
    expect(run.line("line.7_personal_exemption_count")).toBe(0);
    expect(run.line("line.18_deductions")).toBe(4_450);
  });

  it("lines 8 and 9 leave out the spouse someone can claim (::line-9-senior-exemptions::b01)", () => {
    const senior = { [SPOUSE_KEYS.dob]: "10/27/1955" };
    const claimed = evaluate(factsWith({ ...senior, [CA_DEPENDENT_OF_ANOTHER_KEYS.spouse]: true }));
    expect(claimed.line("line.9_senior_exemption_count")).toBeUndefined();
    const notClaimed = evaluate(factsWith(senior));
    expect(notClaimed.line("line.9_senior_exemption_count")).toBe(1);
    expect(notClaimed.line("line.9_senior_exemption_amount")).toBe(153);
  });

  it("a claimable filer's renter's credit waits for question 5, and lines 47 and 48 with it", () => {
    const run = evaluate(factsWith({ [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: true }));
    expect(run.pending).toContain(CA_RENTERS_CREDIT_KEY);
    expect(run.line("line.46_renters_credit")).toBeUndefined();
    expect(run.line("line.47_total_credits")).toBeUndefined();
    expect(run.line("line.48_tax_after_credits")).toBeUndefined();
  });
});

describe("the renter's credit", () => {
  it("is blank with no record stated, and not asked", () => {
    const run = evaluate(factsWith({}, [], [CA_RENTERS_CREDIT_KEY]));
    expect(run.line("line.46_renters_credit")).toBeUndefined();
    expect(run.line("line.48_tax_after_credits")).toBe(1_638);
    expect(run.pending).toEqual([]);
  });

  it("with Schedule P (540) completed, is its Section B1 line 15 column (b)", () => {
    const run = evaluate(base.facts, [decision("decisions.scope.must_file_schedule_p", true)]);
    const scheduleP = run.result.forms
      .get("schedule-p")
      ?.fields.find(
        (each) => each.fieldId === "schedule-p.2.part3.15_renters_credit_used_col_b",
      )?.result;
    expect(scheduleP?.ok ? scheduleP.value : undefined).toBe(120);
    expect(run.line("line.46_renters_credit")).toBe(120);
    expect(run.line("line.47_total_credits")).toBe(120);
    expect(run.line("line.48_tax_after_credits")).toBe(1_638 - 120);
  });
});

describe("line 91 with the lookup table and a worksheet amount", () => {
  it("adds the stated worksheet amount to the table's", () => {
    const run = evaluate(factsWith({}, [added("use_tax.owed_amount", 40, "use_tax")]));
    expect(run.line("line.91_use_tax")).toBe(49);
  });

  it("without the table, the stated amount is asked again", () => {
    const run = evaluate(factsWith({}, [], [CA_RETURN_AMOUNT_KEYS.useTaxLookupTable]));
    expect(run.pending).toContain("use_tax.owed_amount");
  });
});

describe("line 73 adds Forms 592-B and 593, rounding the total once", () => {
  it("$126.40 + $1,000.30 = $1,127", () => {
    const run = evaluate(
      factsWith({ [CA_RETURN_AMOUNT_KEYS.withholding592B]: 126.4 }, [
        added(CA_RETURN_AMOUNT_KEYS.withholding593, 1_000.3),
      ]),
    );
    expect(run.line("line.73_withholding_592b_593")).toBe(1_127);
  });
});

describe("the header answers", () => {
  it("print the taxpayer's suffix, the spouse's prior name and a foreign address", () => {
    const run = evaluate(
      factsWith({}, [
        added(RETURN_HEADER_KEYS.suffix, "III", "identity"),
        added(RETURN_HEADER_KEYS.spousePriorLastName, "Ostrander", "identity"),
        added(
          RETURN_HEADER_KEYS.foreignAddress,
          { country: "Canada", provinceStateCounty: "British Columbia", postalCode: "V6B 1A1" },
          "identity",
        ),
      ]),
    );
    expect(run.line("header.suffix")).toBe("III");
    expect(run.line("header.spouse_prior_name")).toBe("Ostrander");
    expect(run.line("header.foreign_country_name")).toBe("Canada");
    expect(run.line("header.foreign_province_state_county")).toBe("British Columbia");
    expect(run.line("header.foreign_postal_code")).toBe("V6B 1A1");
  });

  it("ask for the residence when the mailing address is not the residence", () => {
    const run = evaluate(factsWith({}, [], [RETURN_HEADER_KEYS.principalResidence]));
    expect(run.pending).toContain(RETURN_HEADER_KEYS.principalResidence);
    expect(run.line("header.residence_street_address")).toBeUndefined();
  });

  it("leave the residence block blank when the box is checked", () => {
    const run = evaluate(base.facts, [
      decision("decisions.scope.mailing_same_as_principal_residence", true),
    ]);
    expect(run.line("header.residence_city")).toBeUndefined();
    expect(run.pending).toEqual([]);
  });

  it("print the Schedule C line B code as the PBA code (tcb-ca-002)", () => {
    const run = evaluate(tcbCa002Scenario.facts, [], tcbCa002Scenario);
    expect(run.line("header.principal_business_activity_code")).toBe("541310");
  });

  it("name a qualifying surviving spouse's child who is not a dependent (line 5)", () => {
    const qss = [decision("decisions.scope.filing_status", "qualifying_surviving_spouse")];
    const facts = factsWith({ [SPOUSE_KEYS.yearOfDeath]: "2024" }, [
      added(SPOUSE_KEYS.yearOfDeath, "2024", "identity"),
    ]);
    const asked = evaluate(facts, qss);
    expect(asked.pending).toContain(RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName);
    const named = evaluate(
      [
        ...facts,
        added(
          RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName,
          "Mira Teskar",
          "filing_status",
        ),
      ],
      qss,
    );
    expect(named.line("header.qualifying_surviving_spouse_instructions_ref")).toBe("Mira Teskar");
  });
});

describe("the Side 5 and 6 choices", () => {
  it("a preparer with no firm prints the preparer's own name as the firm", () => {
    const run = evaluate(
      factsWith({ [RETURN_PREPARER_KEY]: { name: "Lorin Haddix", ptin: "P01234521" } }),
    );
    expect(run.line("signing.preparer_firm_name")).toBe("Lorin Haddix");
    expect(run.line("signing.preparer_phone")).toBeUndefined();
  });

  it("a designee not authorized: No, and no name or phone", () => {
    const run = evaluate(
      factsWith({ [CA_RETURN_ELECTION_KEYS.thirdPartyDesignee]: { authorized: false } }),
    );
    expect(run.line("signing.third_party_designee_authorized")).toBe("no");
    expect(run.line("signing.third_party_designee_name")).toBeUndefined();
  });

  it("health care information No, and no organ donor box for a false answer", () => {
    const run = evaluate(
      factsWith({
        [CA_RETURN_ELECTION_KEYS.healthCoverageInformation]: false,
        [CA_RETURN_ELECTION_KEYS.organDonorSpouse]: false,
      }),
    );
    expect(run.line("signing.wants_health_care_coverage_info")).toBe("no");
    expect(run.line("signing.organ_donor_spouse_rdp")).toBeUndefined();
  });
});

describe("no new answers, nothing changes (alex)", () => {
  const run = evaluate(alexScenario.facts, [], alexScenario);

  it("the finished lines are blank and nothing new is asked", () => {
    const blank = [
      "header.suffix",
      "header.prior_name",
      "header.claimed_as_dependent",
      "header.is_amended_return",
      "line.46_renters_credit",
      "line.73_withholding_592b_593",
      "line.94_use_tax_balance",
      "line.98_applied_to_2026_estimated_tax",
      "line.110_total_contributions",
      "line.112_interest_and_late_penalties",
      "line.112_ftb_5805_attached",
      "line.116_direct_deposit_amount",
      "signing.preparer_name",
      "signing.third_party_designee_authorized",
    ];
    expect(blank.map(run.line)).toEqual(blank.map(() => undefined));
    expect(blank.some(run.gap)).toBe(false);
    expect(run.pending).toEqual([]);
  });

  it("alex's locked lines stay", () => {
    expect(run.line("line.7_personal_exemption_count")).toBe(1);
    expect(run.line("line.18_deductions")).toBe(5_706);
    expect(run.line("line.91_use_tax")).toBe(0);
    expect(run.line("line.111_amount_you_owe")).toBe(3);
  });
});
