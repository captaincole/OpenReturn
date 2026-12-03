/*
 * Form 1040 fields that read stated answers (federal/1040/answers.ts), on a
 * whole return. The synthetic musenge scenario is the base; each test changes
 * one answer. Cases that one return cannot show (a foreign address, a filer
 * someone can claim, a dual-status alien, the lump-sum election, an HFD, the
 * ACTC opt-out, Form 8888, an education credit recapture) are here.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HEALTH_COVERAGE_KEYS,
  CHILD_UNEARNED_INCOME_KEYS,
  CLEAN_VEHICLE_KEYS,
  EIC_KEYS,
  FEDERAL_RETURN_KEYS,
  NET_INVESTMENT_INCOME_KEYS,
  RETURN_HEADER_KEYS,
  STUDENT_LOAN_KEYS,
  makeRefundDepositFactKey,
  makeRetirementDistributionFactKey,
  makeSocialSecurityFactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form1040FilingInfo } from "../../../../src/federal/1040/filingInfo.js";
import { line4cBox3, line4cBox3Amount } from "../../../../src/federal/1040/incomeAnswers.js";
import { dependentStandardDeduction } from "../../../../src/federal/1040/lines.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { musengeScenario as base } from "../../../scenarios/synthetic/musenge/index.js";

const keys = FEDERAL_RETURN_KEYS;

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base decisions with one replaced. */
const decisionsWith = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-1040-answers-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-1040")?.fields.find((each) => each.fieldId === `form-1040.${id}`)
      ?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (id: string) => (field(id) as { unsupported?: boolean })?.unsupported === true;
  return { value, gap, pending: pendingInputs(result) };
}

/* Every stated answer of the base dropped: the facts of a return that states none. */
const NO_ANSWERS = Object.fromEntries(
  base.facts
    .filter(
      (fact) =>
        fact.key.startsWith("federal_return.") ||
        fact.key === makeRefundDepositFactKey(1) ||
        fact.key === "return_preparer.paid_preparer",
    )
    .map((fact) => [fact.key, undefined]),
);

describe("no stated answers: the boxes stay blank", () => {
  const run = evaluate(
    factsWith(NO_ANSWERS),
    decisionsWith("decisions.refund.refund_full_overpayment_federal", true),
  );
  const blank = [
    "header.tax_year_beginning",
    "header.tax_year_ending_md",
    "header.tax_year_ending_year",
    "header.filed_pursuant_9100_2",
    "header.combat_zone_checkbox",
    "header.other_checkbox",
    "header.foreign_country_name",
    "header.presidential_campaign_you",
    "header.nonresident_alien_spouse_checkbox",
    "line.1b",
    "line.1d",
    "line.1h_type",
    "line.1i",
    "line.4c_qcd",
    "line.4c_box3",
    "line.5c_pso",
    "line.5c_box3",
    "line.6c_lump_sum_election",
    "line.12a_you_as_dependent",
    "line.12b_dual_status_alien",
    "line.16_from_other_form",
    "line.former_spouse_ssn",
    "line.27b_clergy_schedule_se",
    "line.28_no_actc_claim",
    "line.35b_routing_number",
    "line.36",
    "page2.third_party_designee_yes",
    "page2.third_party_designee_no",
    "signing.taxpayer_ip_pin",
    "signing.preparer_name",
    "signing.preparer_self_employed",
  ];
  it.each(blank)("%s is blank", (id) => {
    expect(run.gap(id)).toBe(false);
    expect(run.value(id)).toBeUndefined();
  });

  it("lines 4b and 5b are the 1099-R amounts; line 35a all of line 34", () => {
    expect(run.value("line.4b")).toBe(12_000);
    expect(run.value("line.5b")).toBe(30_000);
    expect(run.value("line.35a")).toBe(run.value("line.34"));
  });
});

describe("the header", () => {
  it("a foreign address fills the three foreign boxes (foreign-address::b01)", () => {
    const foreign = {
      country: "Zambia",
      provinceStateCounty: "Lusaka Province",
      postalCode: "10101",
    };
    const run = evaluate(
      factsWith({}, [row("identity", RETURN_HEADER_KEYS.foreignAddress, foreign)]),
    );
    expect(run.value("header.foreign_country_name")).toBe("Zambia");
    expect(run.value("header.foreign_province_state_county")).toBe("Lusaka Province");
    expect(run.value("header.foreign_postal_code")).toBe("10101");
  });

  it("the Other box with an amount", () => {
    const run = evaluate(
      factsWith({ [keys.otherNotation]: { notation: "Section 965", amount: 1_250 } }),
    );
    expect(run.value("header.other_checkbox")).toBe(true);
    expect(run.value("header.other_description")).toBe("Section 965");
    expect(run.value("header.other_amount")).toBe(1_250);
    expect(run.value("header.other_additional")).toBeUndefined();
  });

  /* The couple's section 6013(g) election, the one fact that Form 8960 also reads. */
  const nonresidentSpouseElection = row(
    "filing_status",
    NET_INVESTMENT_INCOME_KEYS.nonresidentSpouseElection,
    "section_6013g",
  );

  it("the spouse's boxes print on a joint return only", () => {
    const run = evaluate(
      factsWith({}, [nonresidentSpouseElection]),
      decisionsWith("decisions.scope.filing_status", "married_filing_separately"),
    );
    expect(run.value("header.presidential_campaign_you")).toBe(true);
    expect(run.value("header.presidential_campaign_spouse")).toBeUndefined();
    expect(run.value("header.nonresident_alien_spouse_checkbox")).toBeUndefined();
    expect(run.value("signing.spouse_ip_pin")).toBeUndefined();
  });

  it("the choice to treat a nonresident spouse as a resident (married-filing-jointly::b03)", () => {
    const run = evaluate(factsWith({}, [nonresidentSpouseElection]));
    expect(run.value("header.nonresident_alien_spouse_checkbox")).toBe(true);
    expect(run.value("header.nonresident_alien_spouse_name")).toBe("Chanda Kalaba");
  });
});

describe("income", () => {
  it("line 1i waits for the election while a W-2 shows combat pay", () => {
    const run = evaluate(factsWith({ [keys.combatPayElection]: undefined }));
    expect(run.value("line.1i")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(keys.combatPayElection);
  });

  it("no election: line 1i is blank", () => {
    const run = evaluate(factsWith({ [keys.combatPayElection]: false }));
    expect(run.value("line.1i")).toBeUndefined();
    expect(run.pending.pendingFacts).not.toContain(keys.combatPayElection);
  });

  it("a QCD above line 4b takes it to 0, not below", () => {
    const run = evaluate(factsWith({ [keys.qcdSpouse]: 15_000 }));
    expect(run.value("line.4b")).toBe(0);
    expect(run.value("line.4c_qcd")).toBe(true);
  });

  describe("a 1099-R with box 7 code Y (irs-1099r-inst-2025::sec::what-s-new::b01)", () => {
    const iraKey = makeRetirementDistributionFactKey("red-rock-savings", "ira");
    const ira = base.facts.find((fact) => fact.key === iraKey)!.value as object;
    const codedY = { [iraKey]: { ...ira, box7: "7Y" } };

    it("takes the stated QCD off line 4b: $12,000 less $5,000", () => {
      const run = evaluate(factsWith(codedY));
      expect(run.value("line.4a")).toBe(12_000);
      expect(run.value("line.4b")).toBe(7_000);
      expect(run.value("line.4c_qcd")).toBe(true);
      expect(run.pending.pendingFacts).not.toContain(keys.qcdSpouse);
    });

    it("asks the owner's QCD while it is not stated", () => {
      const run = evaluate(factsWith({ ...codedY, [keys.qcdSpouse]: undefined }));
      expect(run.pending.pendingFacts).toContain(keys.qcdSpouse);
      expect(run.pending.pendingFacts).not.toContain(keys.qcdTaxpayer);
    });
  });

  it("the PSO exclusion stops at the premiums when they are under $3,000", () => {
    const run = evaluate(factsWith({ [keys.psoPremiumsSpouse]: 1_800 }));
    expect(run.value("line.5b")).toBe(28_200);
  });

  it("an HFD checks box 3; its word cannot go in the amount-typed entry space (line-4c::b01)", () => {
    const ira = {
      gross: 12_000,
      taxable: 12_000,
      rollover: false,
      form8606Filers: 0,
      form8606PartI: false,
    };
    const info = {
      iraDistributions: ira,
      hsaHolders: [{ fundingDistribution: 4_000 }],
    } as unknown as Form1040FilingInfo;
    const form = {} as never;
    expect(line4cBox3(form, info)).toBe(true);
    expect(line4cBox3Amount(form, info)).toMatchObject({ unsupported: true });
    const none = { iraDistributions: ira, hsaHolders: [] } as unknown as Form1040FilingInfo;
    expect(line4cBox3(form, none)).toBeUndefined();
    expect(line4cBox3Amount(form, none)).toBeUndefined();
  });

  it("the lump-sum election checks line 6c and leaves line 6b a gap", () => {
    const benefits = { payerName: "Social Security Administration", box5: 18_000 };
    const run = evaluate(
      factsWith({}, [
        row("retirement", makeSocialSecurityFactKey("ssa"), benefits),
        row("other", keys.lumpSumElection, true),
      ]),
    );
    expect(run.value("line.6c_lump_sum_election")).toBe(true);
    expect(run.gap("line.6b")).toBe(true);
  });
});

describe("deductions", () => {
  it("someone can claim the taxpayer: line 12a and the dependents' worksheet", () => {
    const run = evaluate(
      factsWith({}, [row("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true)]),
    );
    expect(run.value("line.12a_you_as_dependent")).toBe(true);
    expect(run.value("line.12a_spouse_as_dependent")).toBeUndefined();
    // Earned income $57,500 + $450 is more than $31,500; one box at $1,600.
    expect(run.value("line.12e")).toBe(33_100);
  });

  it("someone can claim the spouse on a joint return: the spouse's box", () => {
    const run = evaluate(factsWith({}, [row("other", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, true)]));
    expect(run.value("line.12a_you_as_dependent")).toBeUndefined();
    expect(run.value("line.12a_spouse_as_dependent")).toBe(true);
    expect(run.value("line.12e")).toBe(33_100);
  });

  it("Form 8615's answer for the child who files checks the taxpayer's box", () => {
    const run = evaluate(
      factsWith({}, [row("other", CHILD_UNEARNED_INCOME_KEYS.claimableAsDependent, true)]),
    );
    expect(run.value("line.12a_you_as_dependent")).toBe(true);
    expect(run.value("line.12e")).toBe(33_100);
  });

  it("the EIC's answer is the taxpayer's only when the return is not joint", () => {
    const yes = row("other", EIC_KEYS.claimableAsDependent, true);
    const joint = evaluate(factsWith({}, [yes]));
    expect(joint.value("line.12a_you_as_dependent")).toBeUndefined();
    const single = evaluate(
      factsWith({}, [yes]),
      decisionsWith("decisions.scope.filing_status", "single"),
    );
    expect(single.value("line.12a_you_as_dependent")).toBe(true);
  });

  /*
   * 1040-F41: Schedule 1 line 21's answer (the filer is claimed as a dependent
   * on another 2025 return), Form 8936's and Form 3853's answers (someone can
   * claim the taxpayer) are the line 12a question, so each checks the box and
   * line 12e takes the Standard Deduction Worksheet for Dependents
   * (irs-1040-inst-2025::sec::line-16::b03). A single dependent with $10,000 of
   * wages gets $10,450, not $15,750.
   */
  it.each([
    ["Schedule 1 line 21's answer", STUDENT_LOAN_KEYS.claimedAsDependent],
    ["Form 8936's answer", CLEAN_VEHICLE_KEYS.claimableAsDependent],
    ["Form 3853's answer", CA_HEALTH_COVERAGE_KEYS.claimableAsDependent],
  ])("%s checks the taxpayer's line 12a box on a return that is not joint", (_, key) => {
    const yes = row("other", key, true);
    const single = evaluate(
      factsWith({}, [yes]),
      decisionsWith("decisions.scope.filing_status", "single"),
    );
    expect(single.value("line.12a_you_as_dependent")).toBe(true);
    expect(
      dependentStandardDeduction({
        earnedIncome: 10_000,
        base: 15_750,
        status: "single",
        boxes: 0,
      }),
    ).toBe(10_450);
  });

  it("a dual-status alien: line 12c and a standard deduction of zero (line-12c-2::b01)", () => {
    const run = evaluate(factsWith({}, [row("other", keys.dualStatusAlien, true)]));
    expect(run.value("line.12b_dual_status_alien")).toBe(true);
    expect(run.value("line.12e")).toBe(0);
  });
});

/*
 * 1040-F38: "If you checked the box on line 12c, your standard deduction is
 * zero" (irs-1040-inst-2025::sec::line-12c-2::b01); section 63(c)(6)(B). The
 * EIC's answer "you or your spouse were a nonresident alien for any part of
 * 2025" is the taxpayer's on a single return, so the filer is dual-status.
 */
describe("a nonresident alien for part of the year (line 12c)", () => {
  const nonresident = row("other", EIC_KEYS.nonresidentAlien, true);

  it("single: the EIC's answer checks line 12c and the standard deduction is zero", () => {
    const run = evaluate(
      factsWith({}, [nonresident]),
      decisionsWith("decisions.scope.filing_status", "single"),
    );
    expect(run.value("line.12b_dual_status_alien")).toBe(true);
    expect(run.value("line.12e")).toBe(0);
  });

  it("head of household: the answer may be the spouse's, so the dual-status answer is asked", () => {
    const decisions = decisionsWith("decisions.scope.filing_status", "head_of_household");
    const run = evaluate(factsWith({}, [nonresident]), decisions);
    expect(run.value("line.12e")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(keys.dualStatusAlien);
    const no = evaluate(
      factsWith({}, [nonresident, row("other", keys.dualStatusAlien, false)]),
      decisions,
    );
    expect(no.value("line.12b_dual_status_alien")).toBeUndefined();
    expect(no.value("line.12e")).toBeGreaterThan(0);
  });

  it("joint: the spouses chose to be taxed as residents, so no box and no question", () => {
    const run = evaluate(factsWith({}, [nonresident]));
    expect(run.value("line.12b_dual_status_alien")).toBeUndefined();
    expect(run.pending.pendingFacts).not.toContain(keys.dualStatusAlien);
  });
});

describe("tax and payments", () => {
  it("an education credit recapture adds to line 16 and fills box 3 (line-16::b01)", () => {
    const run = evaluate(factsWith({}, [row("other", keys.educationCreditRecapture, 500)]));
    expect(run.value("line.16")).toBe(5_814 + 500);
    expect(run.value("line.16_from_other_form")).toBe(true);
    expect(run.value("line.16_other_form_number")).toBe("ECR 500");
  });

  it("declining the ACTC checks line 28's box and leaves line 28 blank", () => {
    const run = evaluate(factsWith({}, [row("other", keys.declineAdditionalChildTaxCredit, true)]));
    expect(run.value("line.28_no_actc_claim")).toBe(true);
    expect(run.value("line.28")).toBeUndefined();
    expect(run.value("line.33")).toBe(9_800);
  });

  it("line 36 is asked when not all of the overpayment is refunded", () => {
    const run = evaluate(factsWith({ [keys.appliedTo2026EstimatedTax]: undefined }));
    expect(run.pending.pendingFacts).toContain(keys.appliedTo2026EstimatedTax);
    expect(run.value("line.35a")).toBeUndefined();
    expect(run.value("line.36")).toBeUndefined();
  });

  it("all of the overpayment applied: line 35a blank, no account", () => {
    const run = evaluate(factsWith({ [keys.appliedTo2026EstimatedTax]: 10_000 }));
    expect(run.value("line.36")).toBe(3_986);
    expect(run.value("line.35a")).toBeUndefined();
    expect(run.value("line.35b_routing_number")).toBeUndefined();
  });

  it("two accounts file Form 8888: lines 35b to 35d stay blank", () => {
    const second = {
      routingNumber: "122105278",
      accountNumber: "5550001",
      accountType: "savings",
      amount: 500,
    };
    const run = evaluate(factsWith({}, [row("other", makeRefundDepositFactKey(2), second)]));
    expect(run.value("line.35b_routing_number")).toBeUndefined();
    expect(run.value("line.35c_checking")).toBeUndefined();
    expect(run.value("line.35d_account_number")).toBeUndefined();
  });

  it("a savings account checks Savings only", () => {
    const savings = { routingNumber: "321270742", accountNumber: "77-1", accountType: "savings" };
    const run = evaluate(factsWith({ [makeRefundDepositFactKey(1)]: savings }));
    expect(run.value("line.35c_savings")).toBe(true);
    expect(run.value("line.35c_checking")).toBeUndefined();
  });
});

describe("designee and preparer", () => {
  it("No: the No box only", () => {
    const run = evaluate(
      factsWith({ [keys.thirdPartyDesignee]: { authorized: false, name: "X" } }),
    );
    expect(run.value("page2.third_party_designee_no")).toBe(true);
    expect(run.value("page2.third_party_designee_yes")).toBeUndefined();
    expect(run.value("page2.designee_name")).toBeUndefined();
  });

  it("a preparer with a firm: the firm's name and EIN", () => {
    const preparer = {
      name: "Nalishebo Phiri",
      ptin: "P00104010",
      firmName: "Phiri Tax Works LLC",
      firmEin: "00-0001040",
    };
    const run = evaluate(factsWith({ "return_preparer.paid_preparer": preparer }));
    expect(run.value("signing.preparer_firm_name")).toBe("Phiri Tax Works LLC");
    expect(run.value("signing.preparer_firm_ein")).toBe("00-0001040");
    expect(run.value("signing.preparer_self_employed")).toBeUndefined();
  });
});
