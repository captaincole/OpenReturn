/*
 * FTB 3800 law audit findings (docs/law-audit/fixes/3800-ca.md), each tested
 * on a whole return. The synthetic karede scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_FILING_STATUS_KEY,
  CA_CHILD_UNEARNED_INCOME_KEYS as CA_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  K1_CATEGORY,
  CHILD_UNEARNED_INCOME_KEYS as KEYS,
  caScheduleCaAdditionKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeRetirementDistributionFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  type DividendFactValue,
  type InterestFactValue,
  type K1HoldingFactValue,
  type ParentCaliforniaReturnFactValue,
  type PartnershipK1FactValue,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import type { Form3800CaFilingInfo } from "../../../../../src/state/ca/3800-ca/filingInfo.js";
import { form3800CaLines } from "../../../../../src/state/ca/3800-ca/form.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { annouraScenario } from "../../../../scenarios/synthetic/annoura/index.js";
import { PARENT_CA_RETURN } from "../../../../scenarios/synthetic/karede/facts.js";
import { karedeScenario as base } from "../../../../scenarios/synthetic/karede/index.js";

const FORM = "form-3800-ca";
const LINE = (id: string) => `form-3800-ca.0.line.${id}`;
const LINE_18 = "form-540.line.18_deductions";
const LINE_19 = "form-540.line.19_taxable_income";
const LINE_31 = "form-540.line.31_tax_amount";
const BOX_3800 = "form-540.line.31_tax_from_ftb_3800";

const W2_KEY = makeW2FactKey("delta-lantern-books");
const INT_KEY = makeInterestFactKey("american-river-savings");
const DIV_KEY = makeDividendFactKey("sierra-foothill-growth");
const PENSION_KEY = makeRetirementDistributionFactKey("orchard-plan", "death-benefit");
const K1_KEY = makePartnershipK1FactKey("alpine-advisory");
const K1_HOLDING_KEY = makeK1HoldingFactKey("alpine-advisory");

const NO_INT_OR_DIV = {
  [INT_KEY]: undefined,
  [DIV_KEY]: undefined,
};

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function categoryOf(key: string): string {
  if (key.startsWith("payer.") && key.includes(".distributions.")) return "retirement";
  if (key.startsWith("account.")) return "investment_income";
  if (key.startsWith("k1.")) return K1_CATEGORY;
  if (key.startsWith("charitable.")) return "charitable";
  if (key.startsWith("state_local_tax.") || key.startsWith("ca_540.schedule_ca.")) {
    return "state_local_tax";
  }
  return key.startsWith("identity.") ? "identity" : "other";
}

function evaluate(
  facts: Record<string, unknown> = {},
  decisions: Record<string, unknown> = {},
  categories: Record<string, string> = {},
) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in facts));
  const added: TaxFactRow[] = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category:
        categories[key] ?? base.facts.find((fact) => fact.key === key)?.category ?? categoryOf(key),
      value,
    }));
  const decided = base.decisions.filter((row) => !(row.decisionKey in decisions));
  const result = evaluateScenario({
    filing: { id: "form-3800-ca-law-audit", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: [
      ...decided,
      ...Object.entries(decisions).map(([key, value]) => decision(key, value)),
    ],
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId!)?.fields.find((each) => each.fieldId === id)?.result;
  };
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const formMissing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, formMissing, pending: pendingInputs(result) };
}

const baseW2 = base.facts.find((fact) => fact.key === W2_KEY)!.value as W2FactValue;
const w2WithWages = (wages: number): W2FactValue => ({
  ...baseW2,
  box1: wages,
  box3: wages,
  box5: wages,
  box16: wages,
});

const parentWith = (overrides: Partial<ParentCaliforniaReturnFactValue>) => ({
  [CA_KEYS.parentCaliforniaReturn]: { ...PARENT_CA_RETURN, ...overrides },
});

const pension: RetirementDistributionFactValue = {
  payerName: "Orchard Growers Pension Plan",
  box1: 10_000,
  box2a: 10_000,
  box7: "4",
  box7IraSepSimple: false,
};

describe("3800-ca-F1: FTB 3800 files on settled line 1 > $2,700", () => {
  it("a 17-year-old's 1099-R pension files FTB 3800 without parent_ca_return and computes tax with it", () => {
    const asks = evaluate({
      ...NO_INT_OR_DIV,
      [PENSION_KEY]: pension,
      [CA_KEYS.parentCaliforniaReturn]: undefined,
      [KEYS.parentReturn]: undefined,
    });
    expect(asks.files(FORM)).toBe(true);
    expect(asks.pending.pendingFacts).toContain(CA_KEYS.parentCaliforniaReturn);
    expect(asks.value(LINE_31)).toBeUndefined();

    const priced = evaluate({
      ...NO_INT_OR_DIV,
      [PENSION_KEY]: pension,
      ...parentWith({ otherChildren: [] }),
    });
    expect(priced.files(FORM)).toBe(true);
    expect(priced.value(LINE("1_child_unearned_income"))).toBe(10_000);
    expect(priced.value(LINE("5_net_unearned_income"))).toBe(7_300);
    // Parent at 9.3% on 7,300 = 679; child tax on 14,994 = 189; 679 + 189 = 868 > regular 335.
    expect(priced.value(LINE("18_child_tax"))).toBe(868);
    expect(priced.value(LINE_31)).toBe(868);
    expect(priced.value(BOX_3800)).toBe(true);
  });

  it("non-California municipal bond interest (Schedule CA line 2b addition) files FTB 3800", () => {
    const muniBond: InterestFactValue = {
      payerName: "Oregon Municipal Trust",
      box8: 10_000,
    };
    const run = evaluate({
      ...NO_INT_OR_DIV,
      [makeInterestFactKey("oregon-muni")]: muniBond,
      [caScheduleCaAdditionKey("2b")]: { amount: 10_000, taxExemptInterest: 10_000 },
      [CA_KEYS.parentCaliforniaReturn]: undefined,
      [KEYS.parentReturn]: undefined,
    });
    expect(run.files(FORM)).toBe(true);
    expect(run.pending.pendingFacts).toContain(CA_KEYS.parentCaliforniaReturn);
  });

  it("a 20-year-old with only 1099-B stock sales files FTB 3800 and asks student and support questions", () => {
    const run = evaluate(
      {
        ...NO_INT_OR_DIV,
        "identity.dob": "05/02/2005",
        [CA_KEYS.parentCaliforniaReturn]: undefined,
        [KEYS.parentReturn]: undefined,
        [makeTradeFactKey("sierra-brokerage", "t1")]: {
          tradeId: "t1",
          description: "100 sh SIERRA INDEX FUND",
          dateAcquired: "03/01/20",
          dateSold: "06/02/25",
          proceeds: 20_000,
          costBasis: 7_000,
        },
      },
      { "decisions.scope.has_reportable_sales": true },
    );
    expect(run.files(FORM)).toBe(true);
    expect(run.pending.pendingFacts).toEqual(
      expect.arrayContaining([KEYS.earnedIncomeOverHalfOfSupport, KEYS.fullTimeStudent]),
    );
  });

  it("line 1 of $2,700 or less does not file FTB 3800", () => {
    const smallPension = { ...pension, box1: 2_700, box2a: 2_700 };
    const run = evaluate({
      ...NO_INT_OR_DIV,
      [PENSION_KEY]: smallPension,
      [CA_KEYS.parentCaliforniaReturn]: undefined,
      [KEYS.parentReturn]: undefined,
    });
    expect(run.files(FORM)).toBe(false);
  });

  it("an adult with the same 1099-R does not file FTB 3800 and gets no child questions", () => {
    const run = evaluate({
      ...NO_INT_OR_DIV,
      [PENSION_KEY]: pension,
      "identity.dob": "06/14/1990",
      [KEYS.parentAlive]: undefined,
      [KEYS.claimableAsDependent]: undefined,
      [KEYS.parentReturn]: undefined,
      [CA_KEYS.parentCaliforniaReturn]: undefined,
    });
    expect(run.files(FORM)).toBe(false);
    expect(
      run.pending.pendingFacts.filter((key) => key.startsWith("child_unearned_income.")),
    ).toEqual([]);
  });
});

describe("3800-ca-F2: joint-return exclusion and tax status use California filing status", () => {
  it("an RDP child filing Single federally and Married/RDP Filing Jointly in CA does not file FTB 3800", () => {
    // Modify annoura (joint RDP return) to a 20-year-old with >$2,700 dividends: FTB 3800 must not fire or block Form 540.
    const template = annouraScenario.facts[0]!;
    const facts: TaxFactRow[] = [
      ...annouraScenario.facts.map((fact) =>
        fact.key === "identity.dob" ? { ...fact, value: "05/02/2005" } : fact,
      ),
      {
        ...template,
        id: "f-rdp-div",
        category: "investment_income",
        key: makeDividendFactKey("coastal-fund"),
        value: {
          payerName: "Coastal Growth Fund",
          box1a: 5_000,
          box1b: 5_000,
        } satisfies DividendFactValue,
      },
      // At 20 Form 540 asks whether someone can claim the filer (claimable-1); no one can.
      {
        ...template,
        id: "f-rdp-claimable",
        category: "other",
        key: CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer,
        value: false,
      },
    ];
    const result = evaluateScenario({
      filing: { id: "rdp-child-joint", taxYear: annouraScenario.taxYear },
      facts,
      decisions: annouraScenario.decisions,
      authEmail: null,
    });
    const form3800 = result.forms.get(FORM);
    expect(form3800?.mustFile.ok && form3800.mustFile.value).toBe(false);
    const line31 = result.forms
      .get("form-540")
      ?.fields.find((each) => each.fieldId === LINE_31)?.result;
    expect(line31?.ok).toBe(true);
  });

  it("a child filing MFJ federally and MFS in California files FTB 3800 and uses California MFS tax", () => {
    const run = evaluate(
      {
        [CA_FILING_STATUS_KEY]: "married_filing_separately",
        [CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes]: false,
        ...parentWith({ otherChildren: [] }),
      },
      { "decisions.scope.filing_status": "married_filing_jointly" },
    );
    expect(run.files(FORM)).toBe(true);

    // Direct check on form3800CaLines: reads info.californiaFilingStatus (MFS), not federal info.filingStatus (MFJ).
    const accessor = {
      "form-540.line.17_ca_agi": 31_000,
      "form-540.line.18_deductions": 5_706,
      "form-540.line.19_taxable_income": 25_294,
      "form-1040.line.1z": 18_000,
    };
    const info: Form3800CaFilingInfo = {
      filingStatus: "married_filing_jointly",
      californiaFilingStatus: "married_filing_separately",
      mustFile: { [FORM]: { decisionKey: "test", value: true, derivation: undefined } },
      form3800CaAnswers: {
        parentName: "Galen R. Ashfordly",
        parentSsn: "400-00-3802",
        parentFilingStatus: "married_filing_jointly",
        parent: { ...PARENT_CA_RETURN, otherChildren: [] },
      },
    };
    const lines = form3800CaLines(accessor, info);
    expect(lines && !("unsupported" in lines)).toBe(true);
    if (!lines || "unsupported" in lines) return;
    // MFS tax on 14,994 is 189 (MFJ would be 150); MFS tax on 25,294 is 395 (MFJ would be 293).
    expect(lines.partIII?.line15).toBe(189);
    expect(lines.partIII?.line17).toBe(395);
    expect(lines.partIII?.line18).toBe(1_147);
  });
});

describe("3800-ca-F3: MFS child whose spouse itemizes is treated as itemizing on line 2", () => {
  const mfsBase = {
    [W2_KEY]: w2WithWages(10_000),
    [INT_KEY]: undefined,
    [DIV_KEY]: {
      payerName: "Sierra Foothill Growth Fund",
      box1a: 10_000,
      box1b: 0,
    } satisfies DividendFactValue,
    [CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes]: true,
    ...parentWith({ otherChildren: [] }),
  };

  it("asks for ca_itemized_for_unearned_income when MFS spouse itemizes even without federal itemizing decision", () => {
    const run = evaluate(mfsBase, {
      "decisions.scope.filing_status": "married_filing_separately",
    });
    expect(run.files(FORM)).toBe(true);
    expect(run.pending.pendingFacts).toContain(CA_KEYS.californiaItemizedForUnearnedIncome);
  });

  it("uses line 2 itemized formula when MFS spouse itemizes and Form 540 line 18 is $5,706 or less", () => {
    /*
     * $4,000 itemized deductions ($4,000 charitable cash on Schedule A / Schedule CA line 29) <= $5,706 standard deduction.
     * $3,000 directly connected to unearned income -> line 2 = max(2,700, 1,350 + 3,000) = 4,350.
     */
    const run = evaluate(
      {
        ...mfsBase,
        "charitable.cash": 4_000,
        "charitable.all_to_fifty_percent_organizations": true,
        [CA_MISC_DEDUCTION_KEYS.investmentFees]: 0,
        [CA_KEYS.californiaItemizedForUnearnedIncome]: 3_000,
      },
      {
        "decisions.scope.filing_status": "married_filing_separately",
        "decisions.scope.must_file_schedule_a": true,
      },
    );
    expect(run.value(LINE_18)).toBe(4_000);
    expect(run.value(LINE_19)).toBe(16_000);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(10_000);
    expect(run.value(LINE("2_unearned_income_deduction"))).toBe(4_350);
    expect(run.value(LINE("3_unearned_income_less_deduction"))).toBe(5_650);
    expect(run.value(LINE("5_net_unearned_income"))).toBe(5_650);
  });
});

describe("3800-ca-F4: Form 1065 K-1 box 4a guaranteed payments for services count as earned income", () => {
  const k1Services: PartnershipK1FactValue = {
    form: "1065",
    entityName: "Alpine Advisory LP",
    entityEin: "00-0001065",
    boxes: [{ box: "4a", amount: 10_000 }],
  };
  const k1Holding: K1HoldingFactValue = {
    californiaScheduleEAdjustment: 0,
  };

  it("excludes K-1 box 4a guaranteed payments for services from line 1 unearned income", () => {
    const run = evaluate({
      "identity.dob": "05/02/2005",
      [KEYS.fullTimeStudent]: true,
      [KEYS.earnedIncomeOverHalfOfSupport]: false,
      [W2_KEY]: undefined,
      [INT_KEY]: undefined,
      [DIV_KEY]: {
        payerName: "Sierra Foothill Growth Fund",
        box1a: 5_000,
        box1b: 0,
      } satisfies DividendFactValue,
      [K1_KEY]: k1Services,
      [K1_HOLDING_KEY]: k1Holding,
      ...parentWith({ otherChildren: [] }),
    });
    expect(run.files(FORM)).toBe(true);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(5_000);
    expect(run.value(LINE("3_unearned_income_less_deduction"))).toBe(2_300);
    expect(run.value(LINE("4_child_taxable_income"))).toBe(9_294);
    expect(run.value(LINE("5_net_unearned_income"))).toBe(2_300);
  });

  it("does not file FTB 3800 when K-1 box 4a guaranteed payments reduce line 1 to $2,700 or less", () => {
    const run = evaluate({
      [W2_KEY]: undefined,
      [INT_KEY]: undefined,
      [DIV_KEY]: {
        payerName: "Sierra Foothill Growth Fund",
        box1a: 1_000,
        box1b: 0,
      } satisfies DividendFactValue,
      [K1_KEY]: k1Services,
      [K1_HOLDING_KEY]: k1Holding,
      [CA_KEYS.parentCaliforniaReturn]: undefined,
      [KEYS.parentReturn]: undefined,
    });
    expect(run.files(FORM)).toBe(false);
  });
});

describe("3800-ca-F5: dependent child is supported, dependent keys align, and itemizes uses dependent standard deduction", () => {
  const dependentDividends = {
    [W2_KEY]: w2WithWages(2_000),
    [INT_KEY]: undefined,
    [DIV_KEY]: {
      payerName: "Sierra Foothill Growth Fund",
      box1a: 10_000,
      box1b: 0,
    } satisfies DividendFactValue,
    ...parentWith({ otherChildren: [] }),
  };

  it("computes FTB 3800 and Form 540 line 31 for a dependent child (via child_unearned_income.claimable_as_dependent)", () => {
    // Wages $2,000 -> CA dependent standard deduction = 2,000 + 450 = 2,450; line 19 = 12,000 - 2,450 = 9,550.
    const run = evaluate({
      ...dependentDividends,
      [KEYS.claimableAsDependent]: true,
    });
    expect(run.files(FORM)).toBe(true);
    expect(run.value("form-540.header.claimed_as_dependent")).toBe(true);
    expect(run.value("form-540.line.7_personal_exemption_count")).toBe(0);
    expect(run.value(LINE_18)).toBe(2_450);
    expect(run.value(LINE_19)).toBe(9_550);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(10_000);
    expect(run.value(LINE("2_unearned_income_deduction"))).toBe(2_700);
    expect(run.value(LINE("4_child_taxable_income"))).toBe(9_550);
    expect(run.value(LINE("5_net_unearned_income"))).toBe(7_300);
    // Line 13 = 679 (9.3% on 7,300); line 14 = 2,250 -> line 15 = 22; line 16 = 701 > line 17 (96).
    expect(run.value(LINE("18_child_tax"))).toBe(701);
    expect(run.value(LINE_31)).toBe(701);
    expect(run.value(BOX_3800)).toBe(true);
  });

  it("accepts ca_return.claimable_as_dependent without asking child_unearned_income.claimable_as_dependent", () => {
    const run = evaluate({
      ...dependentDividends,
      [KEYS.claimableAsDependent]: undefined,
      [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: true,
    });
    expect(run.files(FORM)).toBe(true);
    expect(run.formMissing(FORM)).not.toContain(KEYS.claimableAsDependent);
    expect(run.value(LINE_18)).toBe(2_450);
    expect(run.value(LINE("18_child_tax"))).toBe(701);
    expect(run.value(LINE_31)).toBe(701);
  });

  it("compares Form 540 line 18 against the dependent standard deduction when deciding if the child itemized", () => {
    /*
     * Dependent std ded = $2,450; itemized deductions = $4,000 (<= $5,706 non-dependent std ded, but > $2,450).
     * With $3,000 directly connected to unearned income, line 2 must be $4,350, not $2,700.
     */
    const run = evaluate(
      {
        ...dependentDividends,
        [KEYS.claimableAsDependent]: true,
        "charitable.cash": 4_000,
        "charitable.all_to_fifty_percent_organizations": true,
        [CA_MISC_DEDUCTION_KEYS.investmentFees]: 0,
        [CA_KEYS.californiaItemizedForUnearnedIncome]: 3_000,
      },
      { "decisions.scope.must_file_schedule_a": true },
    );
    expect(run.value(LINE_18)).toBe(4_000);
    expect(run.value(LINE("2_unearned_income_deduction"))).toBe(4_350);
    expect(run.value(LINE("3_unearned_income_less_deduction"))).toBe(5_650);
  });
});
