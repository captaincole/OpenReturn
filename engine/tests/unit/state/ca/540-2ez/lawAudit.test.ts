/*
 * Law audit Class 1 fixes for Form 540 2EZ (docs/law-audit/forms/540-2ez.md).
 * Each describe block locks one confirmed finding.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_RETURN_AMOUNT_KEYS,
  DATE_OF_DEATH_KEYS,
  GAMBLING_KEYS,
  K1_CATEGORY,
  NOL_CATEGORY,
  NOL_KEYS,
  RETURN_HEADER_KEYS,
  SPOUSE_KEYS,
  caNoIdKeyForDependentKey,
  caScheduleCaAdditionKey,
  caScheduleCaSubtractionKey,
  makeCaContributionFactKey,
  makeCaRefundDepositFactKey,
  makeDependentFactKey,
  makeDividendFactKey,
  makeEmployeeBusinessExpensesFactKey,
  makeForeignCorporationFactKey,
  makeInterestFactKey,
  makePficFundFactKey,
  makeRetirementDistributionFactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  type CaNoIdDependentFactValue,
  type DependentFactValue,
  type DividendFactValue,
  type EmployeeBusinessExpensesFactValue,
  type ForeignCorporationFactValue,
  type InterestFactValue,
  type PficFundFactValue,
  type RefundDepositAccountFactValue,
  type RetirementDistributionFactValue,
  type TrustK1FactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { depositAmounts } from "../../../../../src/state/ca/540-2ez/balances.js";
import {
  rentersCredit,
  rentersRecordComplete,
  type RentersCreditInputs,
} from "../../../../../src/state/ca/540-2ez/rentersCredit.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { adelornaScenario as base } from "../../../../scenarios/synthetic/adelorna/index.js";

const W2 = makeW2FactKey("pocket-unified");
const PENSION = makeRetirementDistributionFactKey("golden-state-trf", "pension");
const INTEREST = makeInterestFactKey("delta-river-cu");
const DIVIDEND = makeDividendFactKey("sutter-index");
const MIRA = makeDependentFactKey("mira-tolvane");
const OREN = makeDependentFactKey("oren-tolvane");

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "law-audit-test",
  });

const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;

const added = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...factOf(W2),
  id: `f-${key}`,
  category,
  key,
  value,
});

function factsWith(
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
  drop: string[] = [],
) {
  return [
    ...base.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

function evaluate(
  facts: TaxFactRow[] = base.facts,
  extra: AIDecisionRow[] = [],
  drop: string[] = [],
) {
  const decisions = [
    ...base.decisions.filter(
      (each) =>
        !drop.includes(each.decisionKey) &&
        !extra.some((one) => one.decisionKey === each.decisionKey),
    ),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-2ez-law-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (id: string, formId = "form-540-2ez") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId?: string) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  const gap = (id: string, formId?: string) => {
    const found = field(id, formId);
    if (!found || found.ok) return undefined;
    const unsupportedReason = (found as { unsupported?: boolean; reason?: string }).unsupported
      ? (found as { reason?: string }).reason
      : undefined;
    const behindReason = (found as { behindGap?: { reason?: string } }).behindGap?.reason;
    return unsupportedReason ?? behindReason;
  };
  return { result, field, value, gap, pending: pendingInputs(result) };
}

describe("540-2ez-F2: waiting upstream 1040/Schedule 1 lines and offsetting Schedule 1 Part I items", () => {
  it("waits when Schedule 1 files with a waiting Part I line (alimony missing agreement date)", () => {
    const facts = factsWith({}, [added("other_income", "other_income.alimony_received", 5000)]);
    const { value, gap } = evaluate(facts);
    expect(value("1.line.16_total_income")).toBeUndefined();
    expect(value("1.line.17_tax_from_2ez_table")).toBeUndefined();
    expect(gap("1.line.17_tax_from_2ez_table")).toBeUndefined();
  });

  it("waits when Schedule 1 files with a waiting Part II line (alimony paid missing agreement date)", () => {
    const facts = factsWith({}, [added("adjustments", "adjustments.alimony_paid", 4000)]);
    const { value, gap } = evaluate(facts);
    expect(value("1.line.16_total_income")).toBeUndefined();
    expect(value("1.line.17_tax_from_2ez_table")).toBeUndefined();
    expect(gap("1.line.17_tax_from_2ez_table")).toBeUndefined();
  });

  it("waits when Form 1040 line 1a waits (W-2 box 11 without nonqualified pension answer)", () => {
    const w2 = { ...(factOf(W2).value as W2FactValue), box11: 1500 };
    const { value, gap } = evaluate(factsWith({ [W2]: w2 }));
    expect(value("1.line.9_total_wages")).toBeUndefined();
    expect(value("1.line.17_tax_from_2ez_table")).toBeUndefined();
    expect(gap("1.line.17_tax_from_2ez_table")).toBeUndefined();
  });

  it("disqualifies when offsetting Schedule 1 Part I items net to $0", () => {
    const facts = factsWith({}, [
      added("other", GAMBLING_KEYS.winningsNotOnW2G, 1000),
      added(NOL_CATEGORY, NOL_KEYS.carryovers, [{ yearOfLoss: 2017, carryoverTo2025: 1000 }]),
      added(NOL_CATEGORY, NOL_KEYS.spousesMarriedAllYears, true),
    ]);
    const { value, gap } = evaluate(facts);
    expect(value("0.line.8b", "schedule-1")).toBe(1000);
    expect(value("0.line.8a", "schedule-1")).toBe(1000);
    expect(value("0.line.10", "schedule-1")).toBe(0);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule 1/);
  });
});

describe("540-2ez-F3: unlisted interest, dividend, and Form 2106 wage sources", () => {
  it("disqualifies when Schedule K-1 reports interest income", () => {
    const k1: TrustK1FactValue = {
      form: "1041",
      entityName: "Tolvane Family Trust",
      entityEin: "12-3456799",
      boxes: [{ box: "1", amount: 5000 }],
    };
    const facts = factsWith({}, [added(K1_CATEGORY, makeTrustK1FactKey("family-trust"), k1)]);
    const { gap } = evaluate(facts);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/Not a Form 540 2EZ return/);
  });

  it("disqualifies when Schedule K-1 reports ordinary dividends", () => {
    const k1: TrustK1FactValue = {
      form: "1041",
      entityName: "Tolvane Family Trust",
      entityEin: "12-3456799",
      boxes: [{ box: "2a", amount: 5000 }],
    };
    const facts = factsWith({}, [added(K1_CATEGORY, makeTrustK1FactKey("family-trust"), k1)]);
    const { gap } = evaluate(facts);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/Not a Form 540 2EZ return/);
  });

  it("disqualifies when Form 2106 excess reimbursements fold into Form 1040 line 1a", () => {
    const form2106: EmployeeBusinessExpensesFactValue = {
      owner: "taxpayer",
      occupation: "Notary Official",
      qualification: "fee_basis_official",
      otherExpenses: 400,
      reimbursements: { otherThanMeals: 1200 },
    };
    const facts = factsWith({}, [
      added("other", makeEmployeeBusinessExpensesFactKey("official"), form2106),
    ]);
    const { value, gap } = evaluate(facts);
    expect(value("line.1a", "form-1040")).toBe(71200);
    expect(value("line.1z", "form-1040")).toBe(71200);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/Form 2106/);
  });

  it("disqualifies when Schedule B has an ABP adjustment reducing Form 1040 line 2b below 1099-INT", () => {
    const intForm: InterestFactValue = {
      ...(factOf(INTEREST).value as InterestFactValue),
      box1: 2000,
      box11: 300,
    };
    const facts = factsWith({ [INTEREST]: intForm }, [
      added("investment_income", "interest.amortize_bond_premium", true),
    ]);
    const { gap } = evaluate(facts);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/line 2b|Not a Form 540 2EZ return/);
  });

  it("disqualifies when Form 8621 reports PFIC dividends on Form 1040 line 3b", () => {
    const pfic: PficFundFactValue = {
      fundName: "Global Equity UCITS",
      fundAddress: "1 Main St, Dublin, Ireland",
      referenceId: "PFIC01",
      shareClass: "Common",
      acquiredDate: "2025-01-15",
      sharesAtYearEnd: 100,
      valueAtYearEnd: 10000,
      regime: "section_1291",
      section1291: {
        distributions: [{ date: "2025-06-15", amount: 500 }],
      },
    };
    const facts = factsWith({}, [added("foreign", makePficFundFactKey("global-ucits"), pfic)]);
    const { gap } = evaluate(facts);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/8621|line 3b|Not a Form 540 2EZ return/);
  });
});

describe("540-2ez-F4: Form 592-B and Form 593 withholding disqualify Form 540 2EZ", () => {
  it("disqualifies when Form 592-B withholding is present", () => {
    const facts = factsWith({}, [
      added("withholding", CA_RETURN_AMOUNT_KEYS.withholding592B, 2000),
    ]);
    expect(evaluate(facts).gap("1.line.17_tax_from_2ez_table")).toMatch(/592-B|593/);
  });

  it("disqualifies when Form 593 real estate withholding is present", () => {
    const facts = factsWith({}, [added("withholding", CA_RETURN_AMOUNT_KEYS.withholding593, 2000)]);
    expect(evaluate(facts).gap("1.line.17_tax_from_2ez_table")).toMatch(/592-B|593/);
  });
});

describe("540-2ez-F5: household credits (codes 170/173/163) and Schedule P disqualify Form 540 2EZ", () => {
  it("disqualifies when Joint Custody HOH credit (code 170) is claimed", () => {
    const facts = factsWith({}, [
      added("other", CA_HOUSEHOLD_CREDITS_KEY, { jointCustodyHeadOfHousehold: true }),
    ]);
    expect(evaluate(facts).gap("1.line.17_tax_from_2ez_table")).toMatch(
      /household credit|Joint Custody|Form 540/,
    );
  });

  it("disqualifies when Senior HOH credit (code 163) is claimed", () => {
    const facts = factsWith({}, [
      added("other", CA_HOUSEHOLD_CREDITS_KEY, { seniorHeadOfHousehold: true }),
    ]);
    expect(evaluate(facts).gap("1.line.17_tax_from_2ez_table")).toMatch(
      /household credit|Senior Head|Form 540/,
    );
  });

  it("disqualifies when Schedule P would file", () => {
    const { gap } = evaluate(base.facts, [decision("decisions.scope.must_file_schedule_p", true)]);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule P/);
  });
});

describe("540-2ez-F7: county and principal residence exclusions", () => {
  it("leaves county, mailing_same_as_residence, and residence blank and unasked when taxpayer is under 18", () => {
    const facts = factsWith(
      { "identity.dob": "06/15/2010" },
      [
        added("other", RETURN_HEADER_KEYS.principalResidence, {
          street: "88 Rivermoor Ln",
          city: "Elk Grove",
          state: "CA",
          zip: "95624",
        }),
      ],
      ["identity.address.county"],
    );
    const { value, pending } = evaluate(
      facts,
      [decision("decisions.scope.mailing_same_as_principal_residence", false)],
      [],
    );
    expect(value("0.header.county_at_filing")).toBeUndefined();
    expect(value("0.header.mailing_same_as_residence")).toBeUndefined();
    expect(value("0.header.residence_street_address")).toBeUndefined();
    expect(pending.pendingFacts).not.toContain("identity.address.county");
    expect(pending.pendingFacts).not.toContain(RETURN_HEADER_KEYS.principalResidence);
    expect(pending.pendingDecisions).not.toContain(
      "decisions.scope.mailing_same_as_principal_residence",
    );
  });

  it("leaves county and residence section blank and unasked when taxpayer did not file a prior-year CA resident return", () => {
    const facts = factsWith(
      {},
      [added("identity", RETURN_HEADER_KEYS.filedPriorYearCaResidentReturn, false)],
      ["identity.address.county"],
    );
    const { value, pending } = evaluate(
      facts,
      [],
      ["decisions.scope.mailing_same_as_principal_residence"],
    );
    expect(value("0.header.county_at_filing")).toBeUndefined();
    expect(value("0.header.mailing_same_as_residence")).toBeUndefined();
    expect(pending.pendingFacts).not.toContain("identity.address.county");
    expect(pending.pendingDecisions).not.toContain(
      "decisions.scope.mailing_same_as_principal_residence",
    );
  });

  it("leaves county blank and unasked when taxpayer resides in a foreign country", () => {
    const facts = factsWith(
      {},
      [
        added("identity", RETURN_HEADER_KEYS.foreignAddress, {
          country: "Canada",
          provinceStateCounty: "British Columbia",
          postalCode: "V6B 1A1",
        }),
      ],
      ["identity.address.county"],
    );
    const { value, pending } = evaluate(facts);
    expect(value("0.header.county_at_filing")).toBeUndefined();
    expect(value("0.header.mailing_same_as_residence")).toBe(true);
    expect(pending.pendingFacts).not.toContain("identity.address.county");
  });
});

describe("540-2ez-F8: line 7 senior count respects datesOfDeath", () => {
  it("excludes a spouse born before Jan 2, 1961 who died in 2025 before reaching age 65", () => {
    const facts = factsWith({ [SPOUSE_KEYS.dob]: "10/01/1960" }, [
      added("identity", DATE_OF_DEATH_KEYS.spouse, "05/01/2025"),
    ]);
    const { value } = evaluate(facts);
    expect(value("1.line.7_senior_exemption_count")).toBeUndefined();
    expect(value("1.line.18_senior_exemption_amount")).toBeUndefined();
  });

  it("counts a spouse who reached 65 on the day before their 65th birthday prior to death", () => {
    const facts = factsWith({ [SPOUSE_KEYS.dob]: "10/01/1960" }, [
      added("identity", DATE_OF_DEATH_KEYS.spouse, "09/30/2025"),
    ]);
    const { value } = evaluate(facts);
    expect(value("1.line.7_senior_exemption_count")).toBe(1);
    expect(value("1.line.18_senior_exemption_amount")).toBe(153);
  });
});

describe("540-2ez-F12: line 12 and line 16 wait when Form 1040 line 4b or 5b waits", () => {
  it("waits on line 12 and line 16 when a 1099-R pension waits for Simplified Method answers", () => {
    const waitingPension: RetirementDistributionFactValue = {
      ...(factOf(PENSION).value as RetirementDistributionFactValue),
      box2a: undefined,
      box2b: { taxableAmountNotDetermined: true },
    };
    const { value, gap } = evaluate(factsWith({ [PENSION]: waitingPension }));
    expect(value("1.line.12_taxable_pension_amount")).toBeUndefined();
    expect(value("1.line.16_total_income")).toBeUndefined();
    expect(value("1.line.17_tax_from_2ez_table")).toBeUndefined();
    expect(gap("1.line.16_total_income")).toBeUndefined();
  });

  it("waits on line 12 when an IRA has a known taxable amount but a pension 1099-R waits", () => {
    const waitingPension: RetirementDistributionFactValue = {
      ...(factOf(PENSION).value as RetirementDistributionFactValue),
      box2a: undefined,
      box2b: { taxableAmountNotDetermined: true },
    };
    const ira: RetirementDistributionFactValue = {
      payerName: "Sierra IRA Trust",
      payerTin: "12-3456798",
      owner: "taxpayer",
      box1: 2000,
      box2a: 2000,
      box7: "7",
      box7IraSepSimple: true,
    };
    const facts = factsWith({ [PENSION]: waitingPension }, [
      added("retirement", makeRetirementDistributionFactKey("sierra-ira", "ira"), ira),
    ]);
    const { value } = evaluate(facts);
    expect(value("1.line.12_taxable_pension_amount")).toBeUndefined();
    expect(value("1.line.16_total_income")).toBeUndefined();
  });
});

describe("540-2ez-F13: line 13 capital gain rounding and Schedule D disqualification", () => {
  it("qualifies when 1099-DIV box 2a includes cents", () => {
    const div: DividendFactValue = {
      ...(factOf(DIVIDEND).value as DividendFactValue),
      box2a: 500.4,
    };
    const { value, gap } = evaluate(factsWith({ [DIVIDEND]: div }));
    expect(gap("1.line.13_capital_gains_distributions")).toBeUndefined();
    expect(value("1.line.13_capital_gains_distributions")).toBe(500);
    expect(value("1.line.16_total_income")).toBe(85926);
  });

  it("disqualifies when Schedule D files even with net-zero capital gain", () => {
    const { gap } = evaluate(base.facts, [decision("decisions.scope.must_file_schedule_d", true)]);
    expect(gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule D/);
  });
});

describe("540-2ez-F14: line 8 and Dependents table FTB 3568 and born-and-died support", () => {
  it("excludes an FTB 3568-ineligible dependent with no SSN/ITIN from line 8 and Dependents table", () => {
    const noIdDep: DependentFactValue = {
      ...(factOf(MIRA).value as DependentFactValue),
      ssn: undefined,
    };
    const ineligible: CaNoIdDependentFactValue = {
      residentOfMexicoOrCanada: false,
      eligibleForItinOrSsn: true,
    };
    const facts = factsWith({ [MIRA]: noIdDep }, [
      added("dependents", caNoIdKeyForDependentKey(MIRA), ineligible),
    ]);
    const { value } = evaluate(facts);
    expect(value("1.line.8_dependent_exemption_count")).toBe(1);
    expect(value("1.dependents.dep1_first_name")).toBe("Oren");
    expect(value("1.dependents.dep2_first_name")).toBeUndefined();
  });

  it("writes 'no id' in the SSN cell for an FTB 3568-eligible dependent", () => {
    const noIdDep: DependentFactValue = {
      ...(factOf(MIRA).value as DependentFactValue),
      ssn: undefined,
    };
    const eligible: CaNoIdDependentFactValue = {
      residentOfMexicoOrCanada: true,
      eligibleForItinOrSsn: false,
      sex: "female",
      countryOfBirth: "Mexico",
      foreignAddress: {
        street: "Calle 5 #10",
        city: "Tijuana",
        country: "Mexico",
        provinceStateCounty: "Baja California",
      },
      citizenship: ["Mexico"],
      documents: [
        { type: "passport", issuedBy: "Mexico", number: "G1234567", expirationDate: "12/31/2028" },
      ],
    };
    const facts = factsWith({ [MIRA]: noIdDep }, [
      added("dependents", caNoIdKeyForDependentKey(MIRA), eligible),
    ]);
    const { value } = evaluate(facts);
    expect(value("1.line.8_dependent_exemption_count")).toBe(2);
    expect(value("1.dependents.dep1_ssn")).toBe("no id");
  });

  it("writes 'Died' in the SSN cell for a child born and died in 2025 without SSN/ITIN", () => {
    const baby: DependentFactValue = {
      ...(factOf(MIRA).value as DependentFactValue),
      ssn: undefined,
      dob: "03/10/2025",
      dateOfDeath: "03/12/2025",
    };
    const { value } = evaluate(factsWith({ [MIRA]: baby }));
    expect(value("1.line.8_dependent_exemption_count")).toBe(2);
    expect(value("1.dependents.dep1_ssn")).toBe("Died");
  });

  it("reports a gap on line 8 when an FTB 3568 dependent has invalid documentation", () => {
    const noIdDep: DependentFactValue = {
      ...(factOf(MIRA).value as DependentFactValue),
      ssn: undefined,
    };
    const badDocs: CaNoIdDependentFactValue = {
      residentOfMexicoOrCanada: true,
      eligibleForItinOrSsn: false,
      sex: "female",
      countryOfBirth: "Mexico",
      foreignAddress: {
        street: "Calle 5 #10",
        city: "Tijuana",
        country: "Mexico",
        provinceStateCounty: "Baja California",
      },
      citizenship: ["Mexico"],
      documents: [
        {
          type: "other",
          subtype: "medical_records",
          issuedBy: "Hospital General",
          number: "MR1",
        },
      ],
    };
    const facts = factsWith({ [MIRA]: noIdDep }, [
      added("dependents", caNoIdKeyForDependentKey(MIRA), badDocs),
    ]);
    const { gap } = evaluate(facts);
    expect(gap("1.line.8_dependent_exemption_count")).toBeDefined();
    expect(gap("1.dependents.dep1_ssn")).toBeDefined();
  });
});

describe("540-2ez-F15: W-2 out-of-state wages when box 16 < box 1 or boxes 15-16 blank", () => {
  it("disqualifies when CA W-2 box 16 is less than box 1", () => {
    const w2: W2FactValue = {
      ...(factOf(W2).value as W2FactValue),
      box1: 80000,
      box15: "CA",
      box16: 50000,
    };
    expect(evaluate(factsWith({ [W2]: w2 })).gap("1.line.17_tax_from_2ez_table")).toMatch(
      /outside California/,
    );
  });

  it("disqualifies when a W-2 with box 1 > 0 leaves boxes 15 and 16 blank", () => {
    const w2: W2FactValue = {
      ...(factOf(W2).value as W2FactValue),
      box15: undefined,
      box16: undefined,
    };
    expect(evaluate(factsWith({ [W2]: w2 })).gap("1.line.17_tax_from_2ez_table")).toMatch(
      /outside California/,
    );
  });
});

describe("540-2ez-F16: Form 5471 CFC dividends and stated Schedule CA 3b differences", () => {
  it("disqualifies when Form 5471 Schedule I reports CFC dividends on lines 5a-5e", () => {
    const cfc: ForeignCorporationFactValue = {
      owner: "taxpayer",
      categories: ["4"],
      votingStockPercentage: 100,
      periodBeginning: "2025-01-01",
      periodEnding: "2025-12-31",
      name: "Pacific Holdings Ltd",
      address: "100 Harbour Rd, George Town, Cayman Islands",
      country: "Cayman Islands",
      incorporationDate: "2020-01-01",
      principalPlaceOfBusiness: "Cayman Islands",
      businessActivityCode: "523900",
      businessActivity: "Holding company",
      functionalCurrency: "USD",
      shareholderIncome: {
        otherDividends: 3000,
        incomeBlocked: false,
        incomeUnblocked: false,
        hasExtraordinaryDispositionAccount: false,
      },
    };
    const facts = factsWith({}, [added("foreign", makeForeignCorporationFactKey("pacific"), cfc)]);
    expect(evaluate(facts).gap("1.line.17_tax_from_2ez_table")).toMatch(
      /5471|dividend|Not a Form 540 2EZ return/,
    );
  });

  it("disqualifies when stated Schedule CA addition.3b or subtraction.3b is non-zero", () => {
    const addFacts = factsWith({}, [added("state_local_tax", caScheduleCaAdditionKey("3b"), 3000)]);
    expect(evaluate(addFacts).gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule CA|3b/);

    const subFacts = factsWith({}, [
      added("state_local_tax", caScheduleCaSubtractionKey("3b"), 500),
    ]);
    expect(evaluate(subFacts).gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule CA|3b/);
  });
});

describe("540-2ez-F17: stated Schedule CA pension/IRA differences disqualify Form 540 2EZ", () => {
  it("disqualifies when stated Schedule CA addition.5b, addition.4b, or subtraction.4b is non-zero", () => {
    const add5b = factsWith({}, [added("state_local_tax", caScheduleCaAdditionKey("5b"), 4000)]);
    expect(evaluate(add5b).gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule CA|5b/);

    const add4b = factsWith({}, [added("state_local_tax", caScheduleCaAdditionKey("4b"), 1000)]);
    expect(evaluate(add4b).gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule CA|4b/);

    const sub4b = factsWith({}, [added("state_local_tax", caScheduleCaSubtractionKey("4b"), 1000)]);
    expect(evaluate(sub4b).gap("1.line.17_tax_from_2ez_table")).toMatch(/Schedule CA|4b/);
  });
});

describe("540-2ez-F22: line 26 Estimated Use Tax Lookup Table", () => {
  it("computes lookup table use tax from line 16 when elected without use_tax.owed_amount", () => {
    const facts = factsWith(
      {},
      [added("use_tax", CA_RETURN_AMOUNT_KEYS.useTaxLookupTable, true)],
      ["use_tax.owed_amount"],
    );
    const { value, pending } = evaluate(facts);
    // adelorna line 16 = 85,836 -> $80,000-$89,999 band = $8.
    expect(value("1.line.26_use_tax")).toBe(8);
    expect(value("1.line.26_no_use_tax_owed")).toBeUndefined();
    expect(pending.pendingFacts).not.toContain("use_tax.owed_amount");
    expect(pending.pendingDecisions).not.toContain("decisions.scope.use_tax_zero_reason");
  });

  it("adds stated use_tax.owed_amount to the lookup table amount", () => {
    const facts = factsWith({ "use_tax.owed_amount": 80 }, [
      added("use_tax", CA_RETURN_AMOUNT_KEYS.useTaxLookupTable, true),
    ]);
    expect(evaluate(facts).value("1.line.26_use_tax")).toBe(88);
  });
});

describe("540-2ez-F23: lines 37-38 single-account deposit equals full refund and rounds to dollars", () => {
  it("sets line 37 to the full refund when there is no second account", () => {
    expect(depositAmounts(500, 200, false)).toEqual({ line37: 500, line38: undefined });
    expect(depositAmounts(500, 0, false)).toEqual({ line37: 500, line38: undefined });
  });

  it("sets line 37 to the full refund when stated amount is <= 0 even with a second account", () => {
    expect(depositAmounts(500, 0, true)).toEqual({ line37: 500, line38: undefined });
    expect(depositAmounts(500, -50, true)).toEqual({ line37: 500, line38: undefined });
  });

  it("rounds the first account's stated amount to whole dollars", () => {
    expect(depositAmounts(1346, 500.6, true)).toEqual({ line37: 501, line38: 845 });
  });

  it("prints full refund on line 37 on a return with one account specifying less than refund", () => {
    const facts = factsWith({}, [], [makeCaRefundDepositFactKey(2)]);
    const { value } = evaluate(facts);
    expect(value("3.line.36_refund_or_no_amount_due")).toBe(1346);
    expect(value("3.line.37_direct_deposit_amount")).toBe(1346);
    expect(value("3.line.38_secondary_direct_deposit_amount")).toBeUndefined();
  });
});

describe("540-2ez-F24: lines 37-38 routing and account number validation and normalization", () => {
  it("omits an account with an invalid routing number prefix or length", () => {
    const badRouting: RefundDepositAccountFactValue = {
      routingNumber: "991000358",
      accountNumber: "40017723",
      accountType: "checking",
    };
    const { value } = evaluate(factsWith({ [makeCaRefundDepositFactKey(1)]: badRouting }));
    expect(value("3.line.37_routing_number")).toBeUndefined();
    expect(value("3.line.37_account_number")).toBeUndefined();
    expect(value("3.line.37_direct_deposit_amount")).toBeUndefined();
  });

  it("strips spaces and special symbols from account numbers while preserving hyphens", () => {
    const messyAccount: RefundDepositAccountFactValue = {
      routingNumber: "121000358",
      accountNumber: "400-177 23#!",
      accountType: "checking",
      amount: 500,
    };
    const { value } = evaluate(factsWith({ [makeCaRefundDepositFactKey(1)]: messyAccount }));
    expect(value("3.line.37_account_number")).toBe("400-17723");
  });

  it("rejects an account number longer than 17 characters", () => {
    const tooLong: RefundDepositAccountFactValue = {
      routingNumber: "121000358",
      accountNumber: "123456789012345678",
      accountType: "checking",
    };
    const { value } = evaluate(factsWith({ [makeCaRefundDepositFactKey(1)]: tooLong }));
    expect(value("3.line.37_account_number")).toBeUndefined();
    expect(value("3.line.37_direct_deposit_amount")).toBeUndefined();
  });
});

describe("540-2ez-F31: line 19 renter's credit spouse homeowner's exemption on non-joint returns", () => {
  const hoh = (separate?: boolean): RentersCreditInputs => ({
    status: "head_of_household",
    fullYearResident: true,
    line16: 70000,
    claimable: false,
    record: {
      paidRentHalfYear: true,
      exemptPropertyHalfYear: false,
      homeownersExemption: "spouse",
      separateResidencesAllYear: separate,
    },
  });

  it("waits when separateResidencesAllYear is missing for HOH with spouse homeowner's exemption", () => {
    expect(rentersCredit(hoh(undefined))).toBe("waiting");
    expect(
      rentersRecordComplete(
        { paidRentHalfYear: true, exemptPropertyHalfYear: false, homeownersExemption: "spouse" },
        false,
        false,
      ),
    ).toBe(false);
  });

  it("denies the credit when spouses did not maintain separate residences all year", () => {
    expect(rentersCredit(hoh(false))).toBe("none");
    expect(
      rentersRecordComplete(
        {
          paidRentHalfYear: true,
          exemptPropertyHalfYear: false,
          homeownersExemption: "spouse",
          separateResidencesAllYear: false,
        },
        false,
        false,
      ),
    ).toBe(true);
  });

  it("allows the full $120 credit when spouses maintained separate residences all year", () => {
    expect(rentersCredit(hoh(true))).toBe(120);
  });
});

describe("540-2ez-F33: Code 400 California Seniors Special Fund eligibility and $153/$306 cap", () => {
  it("omits Code 400 when neither spouse is 65+ (line 7 blank)", () => {
    const facts = factsWith({ [SPOUSE_KEYS.dob]: "05/14/1980" }, [
      added("other", makeCaContributionFactKey(400), 100),
    ]);
    const { value } = evaluate(facts);
    expect(value("1.line.7_senior_exemption_count")).toBeUndefined();
    expect(value("2.line.contrib_400_ca_seniors_special_fund")).toBeUndefined();
    // Only base contributions 405 ($20) + 423 ($195) = $215.
    expect(value("3.line.34_total_contributions")).toBe(215);
  });

  it("caps Code 400 at $153 for one eligible senior and $306 for two eligible seniors", () => {
    const oneSenior = factsWith({}, [added("other", makeCaContributionFactKey(400), 500)]);
    const res1 = evaluate(oneSenior);
    expect(res1.value("1.line.7_senior_exemption_count")).toBe(1);
    expect(res1.value("2.line.contrib_400_ca_seniors_special_fund")).toBe(153);
    expect(res1.value("3.line.34_total_contributions")).toBe(215 + 153);

    const twoSeniors = factsWith({ "identity.dob": "08/03/1955" }, [
      added("other", makeCaContributionFactKey(400), 500),
    ]);
    const res2 = evaluate(twoSeniors);
    expect(res2.value("1.line.7_senior_exemption_count")).toBe(2);
    expect(res2.value("2.line.contrib_400_ca_seniors_special_fund")).toBe(306);
    expect(res2.value("3.line.34_total_contributions")).toBe(215 + 306);
  });

  it("omits Code 400 when senior cannot claim Senior Exemption Credit (line 6 checked)", () => {
    const facts = factsWith(
      { [CA_DEPENDENT_OF_ANOTHER_KEYS.spouse]: true },
      [added("other", makeCaContributionFactKey(400), 100)],
      [MIRA, OREN],
    );
    const { value } = evaluate(facts);
    expect(value("0.header.claimed_as_dependent")).toBe(true);
    expect(value("2.line.contrib_400_ca_seniors_special_fund")).toBeUndefined();
    expect(value("3.line.34_total_contributions")).toBe(215);
  });
});
