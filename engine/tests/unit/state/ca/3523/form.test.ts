/*
 * FTB 3523 on a whole return: who files, what it asks, Section A or B from
 * the facts, the K-1 credits under the 41(g) limit, the gaps, Schedule CA
 * (540) line 3 and Form 540 line 43, and "no facts, nothing changes". The
 * synthetic ragan scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  CA_RESEARCH_CREDIT_KEYS,
  isCaPassiveCreditFactKey,
  isCaResearchPassThroughFactKey,
  makeCaPassiveCreditFactKey,
  RESEARCH_CREDIT_KEY,
  SPOUSE_KEYS,
  type CaResearchCreditFactValue,
  type CaResearchPassThroughFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  CONTROLLED_GROUP_GAP,
  PASSIVE_BUSINESS_GAP,
} from "../../../../../src/state/ca/3523/figures.js";
import { CA_RESEARCH_GAP } from "../../../../../src/state/ca/schedule-ca/answerLines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { kirunaScenario as kiruna } from "../../../../scenarios/synthetic/kiruna/index.js";
import { leoninScenario as leonin } from "../../../../scenarios/synthetic/leonin/index.js";
import {
  californiaResearch,
  lab,
  LAB_KEY,
  research,
} from "../../../../scenarios/synthetic/ragan/facts.js";
import { raganScenario as base } from "../../../../scenarios/synthetic/ragan/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const SONAR_KEY = "ca_research_pass_through.torrey-pines-sonar-partners";
const isCaliforniaResearch = (key: string) =>
  key === CA_RESEARCH_CREDIT_KEYS.ownResearch ||
  key === CA_RESEARCH_CREDIT_KEYS.carryover ||
  isCaResearchPassThroughFactKey(key);

const replacing = (facts: TaxFactRow[], replacement: TaxFactRow) => [
  ...facts.filter((fact) => fact.key !== replacement.key),
  replacement,
];
const withCalifornia = (value: Partial<CaResearchCreditFactValue>) =>
  replacing(base.facts, row("self_employment", CA_RESEARCH_CREDIT_KEYS.ownResearch, value));
const withSonar = (value: Partial<CaResearchPassThroughFactValue>) =>
  replacing(base.facts, row("state_local_tax", SONAR_KEY, value));

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3523-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-3523", id);
  const missing = form("form-3523")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const gapText = (result: unknown) => JSON.stringify(result);

describe("who files", () => {
  it("files with the California research fact on a Form 540 return, and asks nothing more", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3523")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("a K-1 credit alone files it, with Sections A and B blank", () => {
    const facts = base.facts.filter((fact) => fact.key !== CA_RESEARCH_CREDIT_KEYS.ownResearch);
    const run = evaluate(facts);
    expect(run.files("form-3523")).toBe(true);
    expect(run.line("0.line.17a_regular_credit")).toBeUndefined();
    expect(run.line("1.line.31a_alternative_simplified_credit")).toBeUndefined();
    /*
     * The federal research credit reduced Schedule C's expenses, so Schedule CA
     * line 3 column B is a gap without the own-research fact, and Form 540
     * line 19 is blank behind it: line 32's section 41(g) limit reads it, so
     * lines 32 and 33 are blank behind the same gap (gapsOnRead.ts).
     */
    const behind = { ok: false, behindGap: { fieldId: "schedule-ca.0.line.b3_subtractions" } };
    const line32 = run.field("form-3523", "1.line.32_pass_through_research_credits");
    expect(line32).toMatchObject(behind);
    expect(gapText(line32)).toContain("form-540.line.19_taxable_income");
    expect(run.field("form-3523", "1.line.33_current_year_research_credit")).toMatchObject(behind);
  });

  it("the explicit decision false does not file it", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3523", false)];
    expect(evaluate(base.facts, decisions).files("form-3523")).toBe(false);
  });

  it("asks for last year's carryover, and line 37 waits for it", () => {
    const facts = base.facts.filter((fact) => fact.key !== CA_RESEARCH_CREDIT_KEYS.carryover);
    const run = evaluate(facts);
    expect(run.missing).toContain(CA_RESEARCH_CREDIT_KEYS.carryover);
    expect(run.line("1.line.37_non_passive_carryover_prior_year")).toBeUndefined();
  });

  it("asks for the research fact again when Section B has no prior years to read", () => {
    const facts = withCalifornia({ ...californiaResearch, method: "alternative_simplified" });
    expect(evaluate(facts).missing).toContain(CA_RESEARCH_CREDIT_KEYS.ownResearch);
  });

  it("asks for a K-1 row again while its attributable income is missing", () => {
    const facts = withSonar({
      entityName: "Torrey Pines Sonar Partners LP",
      entityId: "00-0003524",
      credit: 2000,
    });
    expect(evaluate(facts).missing).toContain(SONAR_KEY);
  });
});

describe("no California research facts: nothing changes", () => {
  const facts = base.facts.filter((fact) => !isCaliforniaResearch(fact.key));
  const run = evaluate(facts);

  it("the form does not file", () => {
    expect(run.files("form-3523")).toBe(false);
  });

  it("Schedule CA line 3 keeps Form 6765's named gap", () => {
    expect(gapText(run.field("schedule-ca", "0.line.b3_subtractions"))).toContain(CA_RESEARCH_GAP);
  });

  it("Form 540 claims no research credit", () => {
    expect(run.value("form-540", "line.43_credit_code")).toBeUndefined();
  });
});

describe("the ragan return", () => {
  const run = evaluate(base.facts);

  it("Schedule CA line 3 gives back the federal credit and takes off the California one", () => {
    expect(run.value("schedule-ca", "0.line.b3_subtractions")).toBe(20950);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(15225);
  });

  it("Form 540 line 43 is the credit claimed on line 39", () => {
    expect(run.value("form-540", "line.43_credit_code")).toBe("183");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(
      run.line("1.line.39_credit_claimed"),
    );
  });

  it("line 38 is lines 35 to 37, and line 42 is what the tax did not use", () => {
    expect(run.line("1.line.38_total_research_credit")).toBe(17706);
    expect(run.line("1.line.39_credit_claimed")).toBe(14505);
    expect(run.line("1.line.42_credit_carryover_future_years")).toBe(3201);
  });
});

describe("the elections and the methods", () => {
  it("the reduced credit: line 17b, line 33 adds it, and Schedule CA takes nothing off", () => {
    const run = evaluate(withCalifornia({ ...californiaResearch, reducedCreditElection: true }));
    expect(run.line("0.line.17b_reduced_regular_credit_280c")).toBe(13352);
    // Line 32 moves with California taxable income (the 41(g) share), which no longer adds 17a.
    const line32 = run.line("1.line.32_pass_through_research_credits") as number;
    expect(run.line("1.line.33_current_year_research_credit")).toBe(13352 + line32);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b3_subtractions")).toBe(20950);
  });

  it("Section B leaves Section A blank", () => {
    const facts = withCalifornia({
      ...californiaResearch,
      method: "alternative_simplified",
      priorThreeYearsQres: [150000, 170000, 190000],
    });
    const run = evaluate(facts);
    expect(run.line("0.line.9_total_qualified_research_expenses")).toBeUndefined();
    expect(run.line("1.line.26_total_qualified_research_expenses")).toBe(203000);
    expect(run.line("1.line.28_prior_qre_divided_by_6")).toBe(85000);
    expect(run.line("1.line.30_qre_credit_3pct")).toBe(3540);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(3540);
  });

  it("only the contract research stated: the other QREs are the federal amounts", () => {
    const facts = withCalifornia({
      method: "regular",
      reducedCreditElection: false,
      grossReceiptsPriorYears: [300000, 340000, 380000, 400000],
      expenses: { contractResearch: { other: 30000 } },
    });
    const run = evaluate(facts);
    expect(run.missing).toEqual([]);
    expect(run.line("0.line.5_wages_qualified_services")).toBe(150000);
    expect(run.line("0.line.6_cost_of_supplies")).toBe(20000);
    expect(run.line("0.line.7_computer_rental_lease_costs")).toBe(6000);
    // 10,000 × 75% + 30,000 × 65%: the consortium amount is the federal one.
    expect(run.line("0.line.8_contract_research_expenses")).toBe(27000);
    expect(run.line("0.line.9_total_qualified_research_expenses")).toBe(203000);
    expect(run.line("0.line.17a_regular_credit")).toBe(15225);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(15225);
  });

  it("an amount stated as 0 stays 0, not the federal amount", () => {
    const facts = withCalifornia({
      ...californiaResearch,
      expenses: { ...californiaResearch.expenses, wages: 0 },
    });
    expect(evaluate(facts).line("0.line.5_wages_qualified_services")).toBe(0);
  });

  it("no California amounts stated: the federal Section F, energy research at 65%", () => {
    const facts = withCalifornia({ method: "regular", reducedCreditElection: false });
    const run = evaluate(facts);
    // Federal line 45 is 33,500 (7,500 + 26,000); California's line 8 is the same here.
    expect(run.line("0.line.8_contract_research_expenses")).toBe(33500);
    expect(run.line("0.line.11_average_annual_gross_receipts")).toBe(585000);
  });
});

describe("the gaps", () => {
  it("a controlled group: lines 17a and 33 are gaps", () => {
    const facts = replacing(
      base.facts,
      row("self_employment", RESEARCH_CREDIT_KEY, { ...research, controlledGroup: true }),
    );
    const run = evaluate(facts);
    expect(gapText(run.field("form-3523", "0.line.17a_regular_credit"))).toContain(
      CONTROLLED_GROUP_GAP,
    );
    expect(gapText(run.field("form-3523", "1.line.33_current_year_research_credit"))).toContain(
      CONTROLLED_GROUP_GAP,
    );
  });

  it("a business she does not materially participate in: line 33 is a gap", () => {
    const facts = replacing(
      base.facts,
      row("self_employment", LAB_KEY, { ...lab, materiallyParticipated: false }),
    );
    const run = evaluate(facts);
    expect(run.line("0.line.17a_regular_credit")).toBe(15225);
    expect(gapText(run.field("form-3523", "1.line.33_current_year_research_credit"))).toContain(
      PASSIVE_BUSINESS_GAP,
    );
  });

  it("a K-1 credit through a disregarded single member LLC: line 32 is a gap", () => {
    const sonar = base.facts.find((fact) => fact.key === SONAR_KEY)
      ?.value as CaResearchPassThroughFactValue;
    const run = evaluate(withSonar({ ...sonar, throughDisregardedSmllc: true }));
    expect(run.field("form-3523", "1.line.32_pass_through_research_credits")?.ok).toBe(false);
  });
});

describe("the K-1 credit", () => {
  const sonar = base.facts.find((fact) => fact.key === SONAR_KEY)
    ?.value as CaResearchPassThroughFactValue;

  it("a K-1 that notes the reduction takes 87.7% under a limit that does not bind", () => {
    const run = evaluate(
      withSonar({ ...sonar, k1NotesReduction: true, attributableTaxableIncome: 100000 }),
    );
    expect(run.line("1.line.32_pass_through_research_credits")).toBe(1754);
  });

  it("the limit left after the current credit goes to the K-1's carryover on line 37", () => {
    const run = evaluate(withSonar({ ...sonar, credit: 1000, attributableTaxableIncome: 100000 }));
    expect(run.line("1.line.32_pass_through_research_credits")).toBe(1000);
    expect(run.line("1.line.37_non_passive_carryover_prior_year")).toBe(1500);
  });
});

describe("law audit: 3523-F1 (RDP joint-return header name)", () => {
  it("prints both partners' names on a joint California RDP return filed single federally", () => {
    const facts: TaxFactRow[] = [
      ...base.facts,
      row("filing_status", CA_FILING_STATUS_KEY, "married_filing_jointly"),
      row("identity", SPOUSE_KEYS.firstName, "Morgan"),
      row("identity", SPOUSE_KEYS.lastName, "Stellmark"),
    ];
    const run = evaluate(facts);
    expect(run.line("0.header.name_on_return")).toBe("Ragan Stellmark & Morgan Stellmark");
    // Non-header fields still carry the RDP partner gap.
    expect(run.field("form-3523", "1.line.33_current_year_research_credit")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });
});

describe("law audit: 3523-F2 (a separate return takes all of the credit, half, or none)", () => {
  const mfsDecisions = (decisions: AIDecisionRow[], userId: string, taxYear: number) => [
    ...decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
    decisionRow({
      userId,
      taxYear,
      key: "decisions.scope.filing_status",
      decision: "married_filing_separately",
      rationale: "t",
    }),
  ];
  const MFS = mfsDecisions(base.decisions, base.userId, base.taxYear);
  // ragan's own $15,225 credit alone: line 32's K-1 share moves with the tax.
  const ownOnly = base.facts.filter((fact) => !isCaResearchPassThroughFactKey(fact.key));
  const share = (answer: string | undefined) =>
    evaluate(
      answer === undefined
        ? ownOnly
        : [...ownOnly, row("other", CA_RESEARCH_CREDIT_KEYS.separateReturnShare, answer)],
      MFS,
    );

  it("asks which part this return takes; lines 1 to 31 figure the whole credit, line 33 waits", () => {
    const run = share(undefined);
    expect(run.missing).toEqual([CA_RESEARCH_CREDIT_KEYS.separateReturnShare]);
    expect(run.line("0.line.17a_regular_credit")).toBe(15225);
    expect(run.line("1.line.33_current_year_research_credit")).toBeUndefined();
    expect(run.field("form-3523", "1.line.33_current_year_research_credit")).not.toMatchObject({
      unsupported: true,
    });
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });

  it("all: line 33 is $15,225 and Schedule CA line 3 takes $15,225 back", () => {
    const run = share("all");
    expect(run.missing).toEqual([]);
    expect(run.line("1.line.33_current_year_research_credit")).toBe(15225);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(15225);
  });

  it("half: line 33 is $7,613, and so is the deduction it lowers", () => {
    const run = share("half");
    expect(run.line("0.line.17a_regular_credit")).toBe(15225);
    expect(run.line("1.line.33_current_year_research_credit")).toBe(7613);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(7613);
  });

  it("none: the spouse's return takes it; line 33 is $0 and nothing is taken back", () => {
    const run = share("none");
    expect(run.line("1.line.33_current_year_research_credit")).toBe(0);
    // Last year's $1,000 carryover (line 37) is this return's own and is still claimed.
    expect(run.line("1.line.37_non_passive_carryover_prior_year")).toBe(1000);
    expect(run.line("1.line.39_credit_claimed")).toBe(1000);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });

  it("a passive-only separate return: all computes, half is a gap on the passive lines", () => {
    const facts = [
      ...leonin.facts.map((fact) =>
        fact.key === makeCaPassiveCreditFactKey("kings-river-research")
          ? { ...fact, value: { ...(fact.value as object), attributableTaxableIncome: 25000 } }
          : fact,
      ),
      {
        id: "f-lived-apart",
        userId: leonin.userId,
        taxYear: leonin.taxYear,
        category: "filing_status",
        key: SPOUSE_KEYS.livedApartAllYear,
        value: true,
        sourceNote: "test",
        createdAt: "2026-12-06T00:00:00Z",
      },
    ];
    const decisions = mfsDecisions(leonin.decisions, leonin.userId, leonin.taxYear);
    const answer = (value: string) => [
      ...facts,
      row("other", CA_RESEARCH_CREDIT_KEYS.separateReturnShare, value),
    ];
    const all = evaluate(answer("all"), decisions);
    expect(all.field("form-3523", "1.line.32_pass_through_research_credits")).toMatchObject({
      ok: true,
    });
    const half = evaluate(answer("half"), decisions);
    expect(half.field("form-3523", "1.line.32_pass_through_research_credits")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(gapText(half.field("form-3523", "1.line.36_allowable_passive_credit"))).toMatch(
      /FTB 3801-CR/,
    );
  });
});

describe("law audit: 3523-F3 (per-entity IRC section 41(g) limit on passive code 183 credits)", () => {
  const withPassiveIncome = (facts: TaxFactRow[], incomes: Record<string, number | undefined>) =>
    facts.map((fact) => {
      if (!isCaPassiveCreditFactKey(fact.key) || !(fact.key in incomes)) return fact;
      const value = { ...(fact.value as Record<string, unknown>) };
      const income = incomes[fact.key];
      if (income === undefined) delete value.attributableTaxableIncome;
      else value.attributableTaxableIncome = income;
      return { ...fact, value };
    });

  it("asks for attributableTaxableIncome on a code 183 passive credit fact and waits", () => {
    const key = makeCaPassiveCreditFactKey("kings-river-research");
    const facts = withPassiveIncome(leonin.facts, { [key]: undefined });
    const run = evaluate(facts, leonin.decisions);
    expect(run.missing).toContain(key);
    expect(run.line("1.line.32_pass_through_research_credits")).toBeUndefined();
    expect(run.line("1.line.34_passive_activity_credit")).toBeUndefined();
    expect(run.line("1.line.36_allowable_passive_credit")).toBeUndefined();
    expect(run.line("1.line.38_total_research_credit")).toBeUndefined();
  });

  it("caps a passive credit from a $0-income entity at $0 even when another passive activity generates passive tax on FTB 3801-CR", () => {
    const key = makeCaPassiveCreditFactKey("kings-river-research");
    const facts = withPassiveIncome(leonin.facts, { [key]: 0 });
    const run = evaluate(facts, leonin.decisions);
    // FTB 3801-CR allows $1,200 from Olive House's passive tax, but Kings River has $0 attributable income.
    expect(run.value("form-3801-cr", "1.line.17_passive_activity_credits_allowed")).toBe(3600);
    expect(run.line("1.line.32_pass_through_research_credits")).toBe(0);
    expect(run.line("1.line.34_passive_activity_credit")).toBe(0);
    expect(run.line("1.line.36_allowable_passive_credit")).toBe(0);
    expect(run.line("1.line.38_total_research_credit")).toBe(0);
    expect(run.line("1.line.39_credit_claimed")).toBe(0);
    // Only the low-income housing credit ($2,400) remains on Form 540.
    expect(run.value("form-540", "line.43_credit_code")).toBe("172");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(2400);
  });

  it("applies section 41(g) separately per passive entity on lines 32, 34, and 36", () => {
    const almadenCur = makeCaPassiveCreditFactKey("almaden-research");
    const almadenPrior = makeCaPassiveCreditFactKey("almaden-research-2024");
    const alviso = makeCaPassiveCreditFactKey("alviso-research");
    /*
     * Kiruna: taxable income 134,294, regular tax 8,775.
     * Almaden (28,000): limit 1,830 (above 1,200 current and 763 + 190 = 953 allowed on 3801-CR).
     * Alviso (5,000): limit roundDollars(5000 / 134294 * 8775) = 327 (below 2,500 current and 1,180 allowed).
     */
    const facts = withPassiveIncome(kiruna.facts, {
      [almadenCur]: 28000,
      [almadenPrior]: 28000,
      [alviso]: 5000,
    });
    const run = evaluate(facts, kiruna.decisions);
    expect(run.line("1.line.32_pass_through_research_credits")).toBe(1200 + 327);
    expect(run.line("1.line.34_passive_activity_credit")).toBe(1200 + 327);
    expect(run.line("1.line.36_allowable_passive_credit")).toBe(953 + 327);
    expect(run.line("1.line.38_total_research_credit")).toBe(1280);
    expect(run.line("1.line.39_credit_claimed")).toBe(1280);
    expect(run.value("schedule-p", "3.part3.16_credit_amount_col_a")).toBe(1280);
  });

  it("shares one section 41(g) limit across current and prior-year passive credits from the same activity", () => {
    const almadenCur = makeCaPassiveCreditFactKey("almaden-research");
    const almadenPrior = makeCaPassiveCreditFactKey("almaden-research-2024");
    const alviso = makeCaPassiveCreditFactKey("alviso-research");
    /*
     * Almaden (10,000): limit roundDollars(10000 / 134294 * 8775) = 653, shared by 763 + 190 = 953 allowed.
     * Alviso (40,000): limit 2,614, above 1,180 allowed.
     */
    const facts = withPassiveIncome(kiruna.facts, {
      [almadenCur]: 10000,
      [almadenPrior]: 10000,
      [alviso]: 40000,
    });
    const run = evaluate(facts, kiruna.decisions);
    expect(run.line("1.line.32_pass_through_research_credits")).toBe(653 + 2500);
    expect(run.line("1.line.34_passive_activity_credit")).toBe(653 + 2500);
    // Combined Almaden allowance capped once at 653 (not min(763, 653) + min(190, 653) = 843).
    expect(run.line("1.line.36_allowable_passive_credit")).toBe(653 + 1180);
    expect(run.line("1.line.38_total_research_credit")).toBe(1833);
  });
});
