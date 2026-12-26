/*
 * The law audit findings of Schedule RDP (docs/law-audit/fixes/schedule-rdp.md),
 * each on a whole return built from the synthetic annoura scenario.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  COMMUNITY_PROPERTY_KEYS,
  FEDERAL_RETURN_KEYS,
  isDividendFactKey,
  isStudentLoanInterestFactKey,
  makeBusinessFactKey,
  makeCanceledDebtFactKey,
  makeCommunityPropertyItemFactKey,
  makeEmployeeBusinessExpensesFactKey,
  makeLiquidationDistributionFactKey,
  makeSelfEmployedHealthPlanFactKey,
  makeSocialSecurityFactKey,
  makeTimberStandFactKey,
  RDP_COMMUNITY_INCOME_SPLIT_KEY,
  RDP_PARTNER_RETURN_KEY,
  rdpAdjustmentKey,
  STUDENT_LOAN_KEYS,
  type RdpPartnerReturnValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { annouraScenario as base } from "../../../../scenarios/synthetic/annoura/index.js";

const LINE_27_D = "1.part1_section_c.27_federal_agi_col_d";

const fact = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

const replaced = (facts: TaxFactRow[], ...changes: TaxFactRow[]) =>
  facts.filter((each) => !changes.some((change) => change.key === each.key)).concat(changes);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-rdp-law-audit", taxYear: base.taxYear },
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
  const gap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const behindGap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok && found.behindGap ? found.behindGap.fieldId : undefined;
  };
  return { value, gap, behindGap, pending: pendingInputs(result).pendingFacts };
}

const dividendKey = (facts: TaxFactRow[]) => facts.find((each) => isDividendFactKey(each.key))!.key;

/* Annoura's return filed as married/RDP filing separately for California (no rental: line 5 is 0). */
const separate = replaced(
  base.facts,
  fact(CA_FILING_STATUS_KEY, "married_filing_separately", "filing_status"),
  fact(rdpAdjustmentKey("c21"), -1253),
  fact(rdpAdjustmentKey("b5"), 0),
);

describe("schedule-rdp-F2: a separate return reports half of the community income", () => {
  it("asks whether the federal return already splits it, and column D waits", () => {
    const run = evaluate(separate);
    expect(run.pending).toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    expect(run.value("form-540", "line.13_federal_agi")).toBeUndefined();
  });
  it("a federal return that reports its own earnings in full is a named gap", () => {
    const run = evaluate([...separate, fact(RDP_COMMUNITY_INCOME_SPLIT_KEY, false)]);
    expect(run.gap("schedule-rdp", LINE_27_D)).toContain("community property item");
  });
  it("a federal return that already splits it stands", () => {
    const run = evaluate([...separate, fact(RDP_COMMUNITY_INCOME_SPLIT_KEY, true)]);
    expect(run.pending).not.toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBe(89347 - 4800 + 1500 + 1253);
  });
  // $95,000 of Annoura's community wages and $38,000 of Alliandre's: each reports $66,500.
  it("with Form 8958's items, column A holds half of both partners' wages", () => {
    const wages = (owner: "taxpayer" | "spouse", amount: number, slug: string) =>
      fact(makeCommunityPropertyItemFactKey(slug), {
        line: "wages",
        description: `${slug} wages`,
        amount,
        basis: "community",
        owner,
      });
    const run = evaluate([
      ...separate.filter((each) => each.key !== COMMUNITY_PROPERTY_KEYS.splitsIncome),
      fact(COMMUNITY_PROPERTY_KEYS.domicileState, "CA"),
      wages("taxpayer", 95000, "annoura"),
      wages("spouse", 38000, "alliandre"),
    ]);
    expect(run.pending).not.toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.value("schedule-rdp", "0.part1_section_a.1a_w2_box_1_wages_col_a")).toBe(66500);
    expect(run.value("schedule-rdp", "0.part1_section_a.1a_w2_box_1_wages_col_d")).toBe(66500);
  });
});

describe("schedule-rdp-F3: a gap or a wait upstream of column A", () => {
  // Form 1040 line 6b is a gap with the lump-sum election (incomeAnswers.ts).
  it("a gap on this filing's Form 1040 leaves column D and Form 540 line 13 blank behind it", () => {
    const run = evaluate([
      ...base.facts,
      fact(makeSocialSecurityFactKey("ssa"), { payerName: "SSA", box5: 10000 }, "retirement"),
      fact(FEDERAL_RETURN_KEYS.lumpSumElection, true),
    ]);
    expect(run.gap("form-1040", "line.6b")).toBeDefined();
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    expect(run.behindGap("schedule-rdp", LINE_27_D)).toBe("form-1040.line.6b");
    expect(run.behindGap("form-540", "line.13_federal_agi")).toBe("form-1040.line.6b");
  });
  // A Form 1099-DIV liquidating distribution waits for its answer (schedule-d/saleDocuments.ts).
  it("while Schedule D line 16 waits, line 7a and column D wait", () => {
    const facts = base.facts.map((each) =>
      isDividendFactKey(each.key)
        ? { ...each, value: { ...(each.value as object), box9: 1000 } }
        : each,
    );
    const run = evaluate(facts);
    expect(run.pending).toContain(makeLiquidationDistributionFactKey(dividendKey(facts)));
    expect(run.value("schedule-d", "1.line.16_combined_gain_loss")).toBeUndefined();
    expect(
      run.value("schedule-rdp", "0.part1_section_a.7a_capital_gain_or_loss_col_d"),
    ).toBeUndefined();
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});

describe("schedule-rdp-F7: the partner's exclusions for the couple's line 6b", () => {
  it("asks for them again when the partner has social security benefits", () => {
    const partner = base.facts.find((each) => each.key === RDP_PARTNER_RETURN_KEY)!;
    const { exclusions: _dropped, ...rest } = partner.value as RdpPartnerReturnValue;
    const run = evaluate(replaced(base.facts, { ...partner, value: rest }));
    expect(run.pending).toContain(RDP_PARTNER_RETURN_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});

/* A separate return whose federal return already reports half of the community income. */
const separateSplit = [...separate, fact(RDP_COMMUNITY_INCOME_SPLIT_KEY, true)];

const stand = (heldFor: "investment" | "trade_or_business", expenditures: number) =>
  fact(makeTimberStandFactKey(`stand-${heldFor}`), {
    standId: `QTP-${heldFor}`,
    heldFor,
    activities: [{ kind: "planting", acres: 20, expenditures, reforestation: true }],
    elects194bDeduction: true,
    elects194aAmortization: true,
  });

describe("schedule-rdp-F9: line 3 with a section 179 deduction", () => {
  // ftb-pub-737-2025::sec::line-3::b01: "your deduction is limited to 50% of the total allowable".
  it("asks for line 3's adjustment when a Schedule C business elects section 179", () => {
    const business = fact(
      makeBusinessFactKey("annoura-consulting"),
      {
        owner: "taxpayer",
        activity: "Water rights consulting",
        grossReceipts: 50000,
        depreciation: {
          assets: [
            {
              description: "Survey equipment",
              placedInService: "2025-03-03",
              cost: 9000,
              recoveryClass: "5_year",
              method: "200DB",
              convention: "HY",
              section179Elected: 9000,
            },
          ],
        },
      },
      "self_employment",
    );
    const run = evaluate([...separateSplit, business]);
    expect(run.pending).toContain(rdpAdjustmentKey("b3"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});

describe("schedule-rdp-F11 and F22: the $5,000 reforestation limit on a separate return", () => {
  it("asks for line 3 with $10,000 of a business's reforestation on one property", () => {
    const run = evaluate([...separateSplit, stand("trade_or_business", 10000)]);
    expect(run.pending).toContain(rdpAdjustmentKey("b3"));
  });
  it("asks for line 24d with $10,000 of an investment property's reforestation", () => {
    const run = evaluate([...separateSplit, stand("investment", 10000)]);
    expect(run.pending).toContain(rdpAdjustmentKey("c24d"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    const answered = evaluate([
      ...separateSplit,
      stand("investment", 10000),
      // The $5,000 over the limit amortizes over 84 months: 1/14 of it in the first year.
      fact(rdpAdjustmentKey("c24d"), -4643),
    ]);
    expect(
      answered.value("schedule-rdp", "1.part1_section_c.24d_reforestation_amortization_col_c"),
    ).toBe(-4643);
  });
  it("asks nothing for $5,000 or less on a property", () => {
    const run = evaluate([...separateSplit, stand("investment", 5000)]);
    expect(run.pending).not.toContain(rdpAdjustmentKey("c24d"));
  });
});

describe("schedule-rdp-F15: the qualified principal residence exclusion limits", () => {
  // $500,000 excluded on Annoura's single return (its limit is $750,000).
  const home = fact(makeCanceledDebtFactKey("home"), {
    amount: 500000,
    kind: "principal_residence",
    title11Case: false,
    insolventBefore: false,
    principalResidence: { loanBalance: 700000, qualifiedPart: 700000, keepsHome: false },
  });
  // ftb-pub-737-2025::sec::mortgage-forgiveness-debt-relief-act::b01: "increased by the amount which exceeds $375,000".
  it("a separate return adds back the $125,000 over $375,000", () => {
    const run = evaluate([...separateSplit, home]);
    expect(run.value("form-982", "0.line.2_total_discharged_excluded")).toBe(500000);
    expect(run.value("schedule-rdp", "0.part1_section_b.8c_cancellation_of_debt_col_c")).toBe(
      125000,
    );
    expect(run.value("schedule-rdp", "0.part1_section_b.8c_cancellation_of_debt_col_d")).toBe(
      125000,
    );
    expect(run.value("schedule-rdp", LINE_27_D)).toBe(89347 - 4800 + 1500 + 1253 + 125000);
  });
  it("a joint return asks for line 8c: the couple's limit needs the partner's exclusion", () => {
    const run = evaluate([...base.facts, home]);
    expect(run.pending).toContain(rdpAdjustmentKey("b8c"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});

describe("schedule-rdp-F18: line 12 with a performing artist's expenses", () => {
  const artist = fact(makeEmployeeBusinessExpensesFactKey("theater"), {
    owner: "taxpayer",
    occupation: "Actor",
    qualification: "qualified_performing_artist",
    otherExpenses: 4000,
    performingArtsEmployersPaid200: 2,
    performingArtsGrossIncome: 15000,
  });
  // ftb-pub-737-2025::sec::line-12::b01: only jointly, unless they lived apart all year.
  it("asks for line 12 on a separate return", () => {
    const run = evaluate([...separateSplit, artist]);
    expect(run.pending).toContain(rdpAdjustmentKey("c12"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
  it("asks nothing on a separate return when the partners lived apart all year", () => {
    const apart = {
      ...artist,
      value: { ...(artist.value as object), livedApartFromSpouseAllYear: true },
    };
    expect(evaluate([...separateSplit, apart]).pending).not.toContain(rdpAdjustmentKey("c12"));
  });
});

describe("schedule-rdp-F19: line 17 with a self-employed health insurance deduction", () => {
  // ftb-pub-737-2025::sec::line-17::b01: the RDP's coverage, or months the RDP's employer's plan was open.
  it("asks for line 17 when this filing takes the deduction", () => {
    const plan = fact(
      makeSelfEmployedHealthPlanFactKey("studio-ppo"),
      {
        description: "Studio PPO",
        establishedUnder: { kind: "schedule_c", factKey: makeBusinessFactKey("studio") },
        healthPremiums: 6000,
      },
      "health_coverage",
    );
    const run = evaluate([...base.facts, plan]);
    expect(run.pending).toContain(rdpAdjustmentKey("c17"));
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});

describe("schedule-rdp-F21: no couple's student loan deduction for a dependent", () => {
  const LINE_21_D = "1.part1_section_c.21_student_loan_interest_col_d";
  const partner = base.facts.find((each) => each.key === RDP_PARTNER_RETURN_KEY)!;
  const partnerWith = (changes: Partial<RdpPartnerReturnValue>) => ({
    ...partner,
    value: { ...(partner.value as RdpPartnerReturnValue), ...changes },
  });
  // Annoura has no Form 1098-E; Alliandre paid $2,500.
  const partnerPays = replaced(
    base.facts.filter(
      (each) =>
        !isStudentLoanInterestFactKey(each.key) &&
        each.key !== STUDENT_LOAN_KEYS.claimedAsDependent,
    ),
    partnerWith({ studentLoanInterestPaid: 2500 }),
  );
  it("asks whether this filing is someone's dependent when only the partner paid interest", () => {
    const run = evaluate(partnerPays);
    expect(run.pending).toContain(STUDENT_LOAN_KEYS.claimedAsDependent);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
  // irs-1040-inst-2025::sec::line-21::b01: "You, or your spouse if filing jointly, aren't claimed as a dependent".
  it("a dependent filer leaves the couple's line 21 at 0", () => {
    const run = evaluate([
      ...partnerPays,
      fact(STUDENT_LOAN_KEYS.claimedAsDependent, true, "education"),
    ]);
    expect(run.value("schedule-rdp", LINE_21_D)).toBe(0);
  });
  it("asks whether the partner is someone's dependent, and a dependent partner leaves it at 0", () => {
    const { claimedAsDependent: _asked, ...rest } = partner.value as RdpPartnerReturnValue;
    const run = evaluate(replaced(base.facts, { ...partner, value: rest }));
    expect(run.pending).toContain(RDP_PARTNER_RETURN_KEY);
    const dependent = evaluate(replaced(base.facts, partnerWith({ claimedAsDependent: true })));
    expect(dependent.value("schedule-rdp", LINE_21_D)).toBe(0);
    expect(evaluate(base.facts).value("schedule-rdp", LINE_21_D)).toBe(2000);
  });
});
