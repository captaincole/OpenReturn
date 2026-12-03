/*
 * Form 540 law audit findings (docs/law-audit/fixes/540.md), each on a whole
 * return. The synthetic jarna scenario (a joint return) and tcb-ca-007 (a
 * separate return) are the bases, changed one answer at a time. Block ids are
 * in ca-540-inst-2025::sec:: unless named.
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_TAX_KEYS,
  BLINDNESS_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_OTHER_TAX_KEYS,
  CA_PAYMENT_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  RETURN_HEADER_KEYS,
  SPOUSE_KEYS,
  makeGovernmentPaymentsFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { carterScenario } from "../../../../scenarios/carter/index.js";
import { egeaninScenario } from "../../../../scenarios/synthetic/egeanin/index.js";
import { jarnaScenario } from "../../../../scenarios/synthetic/jarna/index.js";
import { tcbCa007Scenario } from "../../../../scenarios/tcb-ca-007/index.js";
import type { Scenario } from "../../../../types.js";

const DESIGN_W2 = makeW2FactKey("fogline-design");
const TRANSIT_W2 = makeW2FactKey("bayline-transit");

/* A fact row shaped like one of the scenario's own. */
const added = (
  scenario: Scenario,
  key: string,
  value: unknown,
  category = "other",
): TaxFactRow => ({
  ...scenario.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The scenario's facts with `replace` swapped in by key, `add` appended and `drop` removed. */
function factsOf(
  scenario: Scenario,
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
  drop: string[] = [],
): TaxFactRow[] {
  return [
    ...scenario.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const decisionOf = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "t",
  });

function evaluate(scenario: Scenario, facts = scenario.facts, extra: AIDecisionRow[] = []) {
  const decisions = [
    ...scenario.decisions.filter(
      (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
    ),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-law-audit", taxYear: scenario.taxYear },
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
  return { line, gap, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

describe("540-F1: the spouse's date of birth on a separate return (date-of-birth-dob::b01)", () => {
  it("prints on a separate return, as on a joint one", () => {
    const separate = evaluate(tcbCa007Scenario);
    expect(separate.line("header.spouse_date_of_birth")).toBe("09/22/1985");
    const joint = evaluate(jarnaScenario);
    expect(joint.line("header.spouse_date_of_birth")).toBe(
      jarnaScenario.facts.find((fact) => fact.key === SPOUSE_KEYS.dob)?.value,
    );
  });

  it("stays blank on a single return", () => {
    const single = evaluate(jarnaScenario, jarnaScenario.facts, [
      decisionOf(jarnaScenario, "decisions.scope.filing_status", "single"),
    ]);
    expect(single.line("header.spouse_date_of_birth")).toBeUndefined();
    expect(single.pending).not.toContain(SPOUSE_KEYS.dob);
  });

  it("is asked on a separate return that lacks it", () => {
    const run = evaluate(tcbCa007Scenario, factsOf(tcbCa007Scenario, {}, [], [SPOUSE_KEYS.dob]));
    expect(run.pending).toContain(SPOUSE_KEYS.dob);
  });
});

describe("540-F2: the county and principal residence section (principal-residence::b01)", () => {
  const SECTION = [
    "header.county_at_filing",
    "header.mailing_same_as_residence",
    "header.residence_street_address",
    "header.residence_city",
  ];
  const blank = (run: ReturnType<typeof evaluate>) => SECTION.map(run.line);

  it("prints on jarna, who filed in 2024 and lives at another address", () => {
    const run = evaluate(jarnaScenario);
    expect(run.line("header.county_at_filing")).toBeDefined();
    expect(run.line("header.mailing_same_as_residence")).toBe(false);
    expect(run.line("header.residence_city")).toBeDefined();
  });

  it("is blank, and not asked, with no 2024 California resident return", () => {
    const facts = factsOf(
      jarnaScenario,
      {},
      [added(jarnaScenario, RETURN_HEADER_KEYS.filedPriorYearCaResidentReturn, false, "identity")],
      [RETURN_HEADER_KEYS.principalResidence, "identity.address.county"],
    );
    const run = evaluate(jarnaScenario, facts);
    expect(blank(run)).toEqual(SECTION.map(() => undefined));
    expect(run.pending).toEqual([]);
  });

  it("is blank for a taxpayer under 18 at the end of 2025", () => {
    const run = evaluate(jarnaScenario, factsOf(jarnaScenario, { "identity.dob": "03/15/2009" }));
    expect(blank(run)).toEqual(SECTION.map(() => undefined));
  });

  it("leaves the county blank for a residence abroad", () => {
    const facts = factsOf(
      jarnaScenario,
      {},
      [
        added(
          jarnaScenario,
          RETURN_HEADER_KEYS.foreignAddress,
          { country: "Canada", provinceStateCounty: "British Columbia", postalCode: "V6B 1A1" },
          "identity",
        ),
      ],
      ["identity.address.county"],
    );
    const run = evaluate(jarnaScenario, facts, [
      decisionOf(jarnaScenario, "decisions.scope.mailing_same_as_principal_residence", true),
    ]);
    expect(run.line("header.county_at_filing")).toBeUndefined();
    expect(run.line("header.mailing_same_as_residence")).toBe(true);
    expect(run.pending).not.toContain("identity.address.county");
  });
});

/*
 * jarna as a single filer someone can claim as a dependent, with one W-2 of
 * `wages` and no renter's credit record.
 */
function claimableSingle(
  wages: number,
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
) {
  const w2 = jarnaScenario.facts.find((fact) => fact.key === DESIGN_W2)!.value as W2FactValue;
  const facts = factsOf(
    jarnaScenario,
    {
      [DESIGN_W2]: { ...w2, box1: wages, box3: wages, box5: wages, box16: wages, box17: 0 },
      [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: true,
      ...replace,
    },
    add,
    [TRANSIT_W2, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, CA_RENTERS_CREDIT_KEY],
  );
  return evaluate(jarnaScenario, facts, [
    decisionOf(jarnaScenario, "decisions.scope.filing_status", "single"),
  ]);
}

describe("540-F3: no personal, blind or senior credit for a filer someone can claim", () => {
  it("a blind filer of 70 someone can claim: lines 7 to 9 give nothing (line-8-blind-exemptions::b01)", () => {
    const run = claimableSingle(18_000, { "identity.dob": "05/05/1955" }, [
      added(jarnaScenario, BLINDNESS_KEYS.taxpayer, true, "identity"),
    ]);
    expect(run.line("header.claimed_as_dependent")).toBe(true);
    expect(run.line("line.7_personal_exemption_count")).toBe(0);
    expect(run.line("line.7_personal_exemption_amount")).toBe(0);
    expect(run.line("line.8_blind_exemption_count")).toBeUndefined();
    expect(run.line("line.9_senior_exemption_count")).toBeUndefined();
    expect(run.line("line.11_total_exemption_amount")).toBe(0);
  });
});

describe("540-F7: the California Standard Deduction Worksheet for Dependents", () => {
  it("no earned income: $1,350, not $5,706", () => {
    expect(claimableSingle(0).line("line.18_deductions")).toBe(1_350);
  });

  it("$18,000 of wages: the chart's $5,706 caps the worksheet's $18,450", () => {
    expect(claimableSingle(18_000).line("line.18_deductions")).toBe(5_706);
  });
});

describe("540-F4: a blind spouse on a separate return (ca-rtc-2025::sec::s17054::f)", () => {
  const BLIND = CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseNoGrossIncome;
  const withBlindSpouse = (extra: TaxFactRow[]) =>
    evaluate(
      tcbCa007Scenario,
      factsOf(tcbCa007Scenario, {}, [
        added(tcbCa007Scenario, BLINDNESS_KEYS.spouse, true, "identity"),
        ...extra,
      ]),
    );

  it("with no gross income and no one to claim the spouse: 1 and $153", () => {
    const run = withBlindSpouse([added(tcbCa007Scenario, BLIND, true, "filing_status")]);
    expect(run.line("line.8_blind_exemption_count")).toBe(1);
    expect(run.line("line.8_blind_exemption_amount")).toBe(153);
  });

  it("asks for the spouse's gross income, and counts nothing while it is missing", () => {
    const run = withBlindSpouse([]);
    expect(run.pending).toContain(BLIND);
    expect(run.line("line.8_blind_exemption_count")).toBeUndefined();
  });

  it("a spouse with gross income, or one another can claim, is not counted", () => {
    const income = withBlindSpouse([added(tcbCa007Scenario, BLIND, false, "filing_status")]);
    expect(income.line("line.8_blind_exemption_count")).toBeUndefined();
    const claimed = withBlindSpouse([
      added(tcbCa007Scenario, BLIND, true, "filing_status"),
      added(tcbCa007Scenario, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, true),
    ]);
    expect(claimed.line("line.8_blind_exemption_count")).toBeUndefined();
  });

  it("is not asked unless the spouse is blind", () => {
    expect(evaluate(tcbCa007Scenario).pending).not.toContain(BLIND);
  });
});

describe("540-F6: a separate return whose spouse itemizes (line-18-...::b01)", () => {
  const ITEMIZES = CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes;

  it("carter, with no itemized deductions: line 18 is $0, not $5,706", () => {
    const standard = evaluate(carterScenario);
    expect(standard.line("line.18_deductions")).toBe(5_706);
    const run = evaluate(carterScenario, factsOf(carterScenario, { [ITEMIZES]: true }));
    expect(run.line("line.18_deductions")).toBe(0);
    expect(run.line("line.19_taxable_income")).toBe(run.line("line.17_ca_agi"));
  });

  it("tcb-ca-007 itemizes $26,850 either way", () => {
    expect(evaluate(tcbCa007Scenario).line("line.18_deductions")).toBe(26_850);
  });

  it("is asked on a separate return, and only there", () => {
    const run = evaluate(carterScenario, factsOf(carterScenario, {}, [], [ITEMIZES]));
    expect(run.pending).toContain(ITEMIZES);
    expect(evaluate(jarnaScenario).pending).not.toContain(ITEMIZES);
  });
});

describe("540-F15: the 5% NQDC tax on line 63 (line-63-other-taxes-and-credit-recapture::b01)", () => {
  const INTEREST = CA_OTHER_TAX_KEYS.section409AInterest;
  const w2 = jarnaScenario.facts.find((fact) => fact.key === DESIGN_W2)!.value as W2FactValue;
  const withCodeZ = (extra: TaxFactRow[] = []) =>
    evaluate(
      jarnaScenario,
      factsOf(
        jarnaScenario,
        { [DESIGN_W2]: { ...w2, box12: [...(w2.box12 ?? []), { code: "Z", amount: 20_000 }] } },
        extra,
      ),
    );
  const base = evaluate(jarnaScenario);

  it("$20,000 in W-2 box 12 code Z with $40 of interest: $1,040 on line 63", () => {
    const run = withCodeZ([added(jarnaScenario, INTEREST, 40)]);
    expect(base.line("line.63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.line("line.63_other_taxes_credit_recapture")).toBe(1_040);
    expect(run.line("line.64_total_tax")).toBe((base.line("line.64_total_tax") as number) + 1_040);
  });

  it("asks for the interest, and lines 63 and 64 wait for it", () => {
    const run = withCodeZ();
    expect(run.pending).toContain(INTEREST);
    expect(run.line("line.63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.line("line.64_total_tax")).toBeUndefined();
    expect(base.pending).not.toContain(INTEREST);
  });
});

describe("540-F16: IRC Section 453A interest on line 63 (ca-rtc-2025::sec::s17560::e)", () => {
  it("$5,000,000 unrecognized of a $6,000,000 sale: $615,000 × 1/6 × 7% = $7,175", () => {
    const obligation = {
      description: "Commercial building",
      unrecognizedGain: 5_000_000,
      gainKind: "long_term_capital_gain",
      yearOfSaleFaceAmount: 6_000_000,
    };
    const run = evaluate(
      jarnaScenario,
      factsOf(jarnaScenario, {}, [
        added(jarnaScenario, ADDITIONAL_TAX_KEYS.deferredTaxObligations, [obligation]),
      ]),
    );
    expect(run.line("line.63_other_taxes_credit_recapture")).toBe(7_175);
  });

  it("$5,000,000 or less outstanding: no interest", () => {
    const obligation = {
      description: "Land",
      unrecognizedGain: 1_000_000,
      gainKind: "long_term_capital_gain",
      yearOfSaleFaceAmount: 5_000_000,
    };
    const run = evaluate(
      jarnaScenario,
      factsOf(jarnaScenario, {}, [
        added(jarnaScenario, ADDITIONAL_TAX_KEYS.deferredTaxObligations, [obligation]),
      ]),
    );
    expect(run.line("line.63_other_taxes_credit_recapture")).toBeUndefined();
  });
});

describe("540-F17 and 540-F18: line 71 (line-71-california-income-tax-withheld::b01)", () => {
  const w2 = jarnaScenario.facts.find((fact) => fact.key === DESIGN_W2)!.value as W2FactValue;
  const base = evaluate(jarnaScenario);
  const line71 = (run: ReturnType<typeof evaluate>) =>
    run.line("line.71_ca_income_tax_withheld") as number;

  it("F17: adds $500 of California tax withheld on a Form 1099-G", () => {
    const form1099G = added(jarnaScenario, makeGovernmentPaymentsFactKey("edd", "1"), {
      payerName: "Employment Development Department",
      box1: 4_000,
      box10a: "CA",
      box11: 500,
    });
    const run = evaluate(jarnaScenario, factsOf(jarnaScenario, {}, [form1099G]));
    expect(line71(run)).toBe(line71(base) + 500);
  });

  it("F18: leaves out $3,000 of New York tax on a W-2 whose box 15 is NY", () => {
    const newYork = { ...w2, box15: "NY", box17: 3_000 };
    const run = evaluate(jarnaScenario, factsOf(jarnaScenario, { [DESIGN_W2]: newYork }));
    expect(line71(run)).toBe(line71(base) - (w2.box17 ?? 0));
  });
});

describe("540-F19: estimated tax paid by an estate, trust or S corporation (line 72)", () => {
  const K1_PAID = CA_PAYMENT_KEYS.k1EstimatedTax;

  it("egeanin's S corporation paid $2,500 for her: line 72 adds it", () => {
    const base = evaluate(egeaninScenario);
    const run = evaluate(egeaninScenario, factsOf(egeaninScenario, { [K1_PAID]: 2_500 }));
    const before = (base.line("line.72_ca_estimated_tax_payments") as number | undefined) ?? 0;
    expect(run.line("line.72_ca_estimated_tax_payments")).toBe(before + 2_500);
  });

  it("is asked of a taxpayer with an S corporation K-1, and not of jarna", () => {
    const run = evaluate(egeaninScenario, factsOf(egeaninScenario, {}, [], [K1_PAID]));
    expect(run.pending).toContain(K1_PAID);
    expect(evaluate(jarnaScenario).pending).not.toContain(K1_PAID);
  });
});

export { DESIGN_W2 };
