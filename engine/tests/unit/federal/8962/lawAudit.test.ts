/*
 * Law-audit findings for Form 8962 (docs/law-audit/fixes/8962.md):
 * 8962-F1, F2, F3, F4, F5, F6, F13, F22, and F34.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CLAIM_OF_RIGHT_KEYS,
  PREMIUM_TAX_CREDIT_KEYS,
  SPOUSE_KEYS,
  isMarketplaceCoverageFactKey,
  isW2FactKey,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeForm8949BoxDecisionKey,
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeSelfEmployedHealthPlanFactKey,
  type BusinessFactValue,
  type MarketplaceCoverageAmounts,
  type MarketplaceCoverageFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form8962RepaymentWaits } from "../../../../src/federal/8962/results.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  ABC_TRADE_ID,
  INTUIT_TRADE_ID,
  MARKETPLACE_COVERAGE,
} from "../../../scenarios/tcb-us-007/facts.js";
import { tcbUs007Scenario as base } from "../../../scenarios/tcb-us-007/index.js";

type Status = "single" | "married_filing_jointly" | "married_filing_separately";

const KEPT_ANSWERS = new Set<string>([
  PREMIUM_TAX_CREDIT_KEYS.allocatesPolicyOrMarriageCalc,
  PREMIUM_TAX_CREDIT_KEYS.mfsException,
]);
const SPOUSE = new Set<string>(Object.values(SPOUSE_KEYS));
const DROPPED = new Set([
  makeForm8949BoxDecisionKey(INTUIT_TRADE_ID),
  makeForm8949BoxDecisionKey(ABC_TRADE_ID),
]);

const template = base.facts[0]!;

const extraFact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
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

function baseDecisions(status: Status, extra: AIDecisionRow[] = []): AIDecisionRow[] {
  const changes: Record<string, unknown> = {
    "decisions.scope.filing_status": status,
    "decisions.scope.has_reportable_sales": false,
    "decisions.scope.must_file_schedule_d": false,
    "decisions.scope.must_file_8949": false,
  };
  const baseRows = base.decisions
    .filter((row) => !DROPPED.has(row.decisionKey))
    .map((row) =>
      row.decisionKey in changes ? { ...row, decision: changes[row.decisionKey] } : row,
    );
  const overrideKeys = new Set(extra.map((row) => row.decisionKey));
  return [...baseRows.filter((row) => !overrideKeys.has(row.decisionKey)), ...extra];
}

interface BuildOptions {
  wages?: number;
  status?: Status;
  mfsException?: boolean;
  omitAllocates?: boolean;
  w2Box12?: Array<{ code: string; amount: number }>;
  homeState?: string;
  coverage?: Partial<MarketplaceCoverageFactValue>;
  monthly?: MarketplaceCoverageAmounts[];
  advancePayment?: number;
  extraFacts?: TaxFactRow[];
  extraDecisions?: AIDecisionRow[];
}

function buildReturn(options: BuildOptions = {}) {
  const status = options.status ?? "single";
  const wages = options.wages ?? 35_000;
  const advance = options.advancePayment ?? 500;
  const kept = base.facts.filter(
    (fact) =>
      (fact.key.startsWith("identity.") && (status !== "single" || !SPOUSE.has(fact.key))) ||
      (status !== "single" && SPOUSE.has(fact.key)) ||
      isW2FactKey(fact.key) ||
      isMarketplaceCoverageFactKey(fact.key) ||
      KEPT_ANSWERS.has(fact.key),
  );
  const rows: TaxFactRow[] = [];
  for (const fact of kept) {
    if (
      options.omitAllocates &&
      fact.key === PREMIUM_TAX_CREDIT_KEYS.allocatesPolicyOrMarriageCalc
    ) {
      continue;
    }
    if (fact.key === "identity.address.state" && options.homeState !== undefined) {
      rows.push({ ...fact, value: options.homeState });
      continue;
    }
    if (isW2FactKey(fact.key)) {
      const w2 = fact.value as W2FactValue;
      rows.push({
        ...fact,
        value: {
          ...w2,
          box1: wages,
          box2: 0,
          box3: wages,
          box5: wages,
          box12: options.w2Box12 ?? [],
        },
      });
      continue;
    }
    if (isMarketplaceCoverageFactKey(fact.key)) {
      const months =
        options.monthly ??
        MARKETPLACE_COVERAGE.months.map((row) => ({ ...row, advancePayment: advance }));
      const annualTotals: MarketplaceCoverageAmounts = {
        enrollmentPremium: months.reduce((acc, row) => acc + (row.enrollmentPremium ?? 0), 0),
        slcspPremium: months.reduce((acc, row) => acc + (row.slcspPremium ?? 0), 0),
        advancePayment: months.reduce((acc, row) => acc + (row.advancePayment ?? 0), 0),
      };
      rows.push({
        ...fact,
        value: {
          ...MARKETPLACE_COVERAGE,
          months,
          annualTotals,
          ...options.coverage,
        },
      });
      continue;
    }
    if (fact.key === PREMIUM_TAX_CREDIT_KEYS.mfsException) {
      rows.push({ ...fact, value: options.mfsException ?? false });
      continue;
    }
    rows.push(fact);
  }
  const factRows = [...rows, ...(options.extraFacts ?? [])];
  const result = evaluateScenario({
    filing: { id: "form-8962-law-audit", taxYear: base.taxYear },
    facts: factRows,
    decisions: baseDecisions(status, options.extraDecisions),
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const isUnsupported = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && "unsupported" in found && found.unsupported === true;
  };
  const isBehindGap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && found.behindGap !== undefined;
  };
  return { result, field, value, files, isUnsupported, isBehindGap };
}

const f8962 = (name: string) => `0.line.${name}`;

describe("8962-F1: W-2 box 12 code FF (QSEHRA) reduces column (e)", () => {
  const qsehra = (months: number[], amounts: { benefit: number; slcsp: number }) =>
    extraFact(
      "health_coverage",
      PREMIUM_TAX_CREDIT_KEYS.qsehra,
      months.map((month) => ({
        month,
        permittedBenefit: amounts.benefit,
        selfOnlyPermittedBenefit: amounts.benefit,
        selfOnlySlcspPremium: amounts.slcsp,
      })),
    );
  const allYear = Array.from({ length: 12 }, (_, index) => index + 1);

  it("waits for the QSEHRA answer and asks it", () => {
    const run = buildReturn({
      wages: 30_000,
      advancePayment: 200,
      w2Box12: [{ code: "FF", amount: 4800 }],
    });
    expect(run.value("form-8962", f8962("11_col_e"))).toBeUndefined();
    expect(run.isUnsupported("form-8962", f8962("11_col_e"))).toBe(false);
    expect(run.result.forms.get("form-8962")?.missingInputs).toContain(
      PREMIUM_TAX_CREDIT_KEYS.qsehra,
    );
  });

  it("line 11: an unaffordable $400 a month all year lowers column (e) by $4,800", () => {
    const plain = buildReturn({ wages: 30_000, advancePayment: 200 });
    const before = plain.value("form-8962", f8962("11_col_e")) as number;
    const run = buildReturn({
      wages: 30_000,
      advancePayment: 200,
      w2Box12: [{ code: "FF", amount: 4800 }],
      // A $900 self-only premium less $400 is $500, above 9.02% of line 3 over 12.
      extraFacts: [qsehra(allYear, { benefit: 400, slcsp: 900 })],
    });
    expect(run.value("form-8962", f8962("3_household_income"))).toBe(30_000);
    expect(run.value("form-8962", f8962("11_col_e"))).toBe(before - 4800);
  });

  it("line 11: an affordable QSEHRA all year allows no credit", () => {
    const run = buildReturn({
      wages: 30_000,
      advancePayment: 200,
      w2Box12: [{ code: "FF", amount: 4800 }],
      // $30,000 × 0.0902 / 12 = $225.50, not less than $600 − $400 = $200.
      extraFacts: [qsehra(allYear, { benefit: 400, slcsp: 600 })],
    });
    expect(run.value("form-8962", f8962("11_col_e"))).toBe(0);
    expect(run.value("form-8962", f8962("24_total_ptc"))).toBe(0);
  });

  it("lines 12–23: reduces only the months the QSEHRA was provided", () => {
    const months = Array.from({ length: 12 }, (_, index) =>
      index >= 2 ? { enrollmentPremium: 650, slcspPremium: 700, advancePayment: 200 } : {},
    );
    const plain = buildReturn({ wages: 30_000, monthly: months });
    const march = plain.value("form-8962", f8962("14_col_e")) as number;
    const run = buildReturn({
      wages: 30_000,
      monthly: months,
      w2Box12: [{ code: "FF", amount: 3600 }],
      extraFacts: [qsehra([4, 5, 6, 7, 8, 9, 10, 11, 12], { benefit: 400, slcsp: 900 })],
    });
    expect(run.value("form-8962", f8962("14_col_e"))).toBe(march);
    expect(run.value("form-8962", f8962("15_col_e"))).toBe(Math.max(0, march - 400));
  });

  it("does not ask for an MFS filer without Exception 2 or when code FF is 0", () => {
    const mfs = buildReturn({
      status: "married_filing_separately",
      mfsException: false,
      w2Box12: [{ code: "FF", amount: 4800 }],
    });
    expect(mfs.value("form-8962", f8962("24_total_ptc"))).toBe(0);
    expect(mfs.result.forms.get("form-8962")?.missingInputs).not.toContain(
      PREMIUM_TAX_CREDIT_KEYS.qsehra,
    );

    const zeroFf = buildReturn({
      wages: 25_000,
      advancePayment: 500,
      w2Box12: [{ code: "FF", amount: 0 }],
    });
    expect(zeroFf.value("form-8962", f8962("24_total_ptc"))).toBe(7800);
  });
});

describe("8962-F2: Net PTC files Schedule 3 and lines 32-33 wait with line 31", () => {
  it("files Schedule 3 automatically when Form 8962 line 26 > 0 and carries net PTC to 1040 lines 31-33", () => {
    const run = buildReturn({ wages: 25_000, advancePayment: 500 });
    expect(run.value("form-8962", f8962("26_net_ptc"))).toBe(1800);
    expect(run.files("schedule-3")).toBe(true);
    expect(run.value("schedule-3", "0.line.9")).toBe(1800);
    expect(run.value("schedule-3", "0.line.15")).toBe(1800);
    expect(run.value("form-1040", "line.31")).toBe(1800);
    expect(run.value("form-1040", "line.32")).toBe(1800);
    expect(run.value("form-1040", "line.33")).toBe(1800);
  });

  it("does not drop line 31 as $0 on lines 32-33 while Form 8962 waits", () => {
    const run = buildReturn({ wages: 25_000, advancePayment: 500, omitAllocates: true });
    expect(run.files("form-8962")).toBe(true);
    expect(run.value("form-8962", f8962("26_net_ptc"))).toBeUndefined();
    expect(run.value("form-1040", "line.31")).toBeUndefined();
    expect(run.value("form-1040", "line.32")).toBeUndefined();
    expect(run.value("form-1040", "line.33")).toBeUndefined();
  });

  it("does not drop line 31 as $0 on lines 32-33 while Schedule 3 Part II waits", () => {
    const run = buildReturn({
      wages: 25_000,
      advancePayment: 500,
      extraFacts: [
        extraFact("other", CLAIM_OF_RIGHT_KEYS.repaid, 4000),
        extraFact("other", CLAIM_OF_RIGHT_KEYS.method, "credit"),
      ],
    });
    expect(run.files("schedule-3")).toBe(true);
    expect(run.value("schedule-3", "0.line.15")).toBeUndefined();
    expect(run.value("form-1040", "line.31")).toBeUndefined();
    expect(run.value("form-1040", "line.32")).toBeUndefined();
    expect(run.value("form-1040", "line.33")).toBeUndefined();
  });

  it("marks lines 32-33 behindGap when Schedule 3 is explicitly forced off with positive net PTC", () => {
    const run = buildReturn({
      wages: 25_000,
      advancePayment: 500,
      extraDecisions: [decision("decisions.scope.must_file_schedule_3", false)],
    });
    expect(run.files("schedule-3")).toBe(false);
    expect(run.isUnsupported("form-1040", "line.31")).toBe(true);
    expect(run.isBehindGap("form-1040", "line.32")).toBe(true);
    expect(run.isBehindGap("form-1040", "line.33")).toBe(true);
  });
});

describe("8962-F3: Schedule 2 and Form 1040 lines 17-18 propagate gaps and wait with Form 8962", () => {
  it("marks Schedule 2 lines 1a/1z/3 and Form 1040 lines 17-18 behindGap when Form 8962 hits a gap", () => {
    const run = buildReturn({
      wages: 90_000,
      advancePayment: 400,
      extraFacts: [
        extraFact("dependents", makeDependentFactKey("child-1"), {
          firstName: "Sam",
          lastName: "Gray",
          ssn: "111-11-1111",
          dob: "2018-05-10",
          relationship: "son",
          monthsLivedWithTaxpayer: 12,
          isUsCitizen: true,
        }),
      ],
    });
    expect(run.isUnsupported("form-8962", f8962("3_household_income"))).toBe(true);
    expect(run.isBehindGap("schedule-2", "0.line.1a_excess_aptc_repayment")).toBe(true);
    expect(run.isBehindGap("schedule-2", "0.line.1z_total_lines_1a_through_1y")).toBe(true);
    expect(run.isBehindGap("schedule-2", "0.line.3_total_lines_1z_and_2")).toBe(true);
    expect(run.isBehindGap("form-1040", "line.17")).toBe(true);
    expect(run.isBehindGap("form-1040", "line.18")).toBe(true);
    expect(run.isBehindGap("form-1040", "line.24")).toBe(true);
  });

  it("waits on Schedule 2 lines 1z/3 and Form 1040 lines 18/22/24 while Form 8962 waits", () => {
    const run = buildReturn({ wages: 90_000, advancePayment: 400, omitAllocates: true });
    expect(run.files("form-8962")).toBe(true);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("form-1040", "line.16")).toBeGreaterThan(0);
    expect(run.value("schedule-2", "0.line.1a_excess_aptc_repayment")).toBeUndefined();
    expect(run.value("schedule-2", "0.line.1z_total_lines_1a_through_1y")).toBeUndefined();
    expect(run.value("schedule-2", "0.line.3_total_lines_1z_and_2")).toBeUndefined();
    expect(run.value("form-1040", "line.17")).toBeUndefined();
    expect(run.value("form-1040", "line.18")).toBeUndefined();
    expect(run.value("form-1040", "line.22")).toBeUndefined();
    expect(run.value("form-1040", "line.24")).toBeUndefined();
  });

  it("form8962RepaymentWaits is true when line 27 is figured and line 29 is still undefined, and false once settled", () => {
    const filing = {
      mustFile: { "form-8962": { decisionKey: "k", value: true, derivation: undefined } },
    };
    expect(form8962RepaymentWaits({ "form-8962.0.line.27_excess_advance_ptc": 2000 }, filing)).toBe(
      true,
    );
    expect(
      form8962RepaymentWaits(
        {
          "form-8962.0.line.27_excess_advance_ptc": 2000,
          "form-8962.0.line.29_excess_advance_ptc_repayment": 1625,
        },
        filing,
      ),
    ).toBe(false);
    expect(form8962RepaymentWaits({ "form-8962.0.line.26_net_ptc": 0 }, filing)).toBe(false);
  });
});

describe("8962-F4: Line 4 highest FPL state across home address, Form 1095-A, and optional override", () => {
  it("uses Alaska FPL when Form 1095-A state is AK even if home address state is CA", () => {
    const months = Array.from({ length: 12 }, () => ({
      enrollmentPremium: 7000 / 12,
      slcspPremium: 7000 / 12,
      advancePayment: 100,
    }));
    const run = buildReturn({
      wages: 35_000,
      homeState: "CA",
      monthly: months,
      coverage: {
        address: { street: "1 Denali Way", city: "Anchorage", state: "AK", zip: "99501" },
        annualTotals: { enrollmentPremium: 7000, slcspPremium: 7000, advancePayment: 1200 },
      },
    });
    expect(run.value("form-8962", f8962("4_alaska"))).toBe(true);
    expect(run.value("form-8962", f8962("4_hawaii"))).toBe(false);
    expect(run.value("form-8962", f8962("4_other_48_states_dc"))).toBe(false);
    expect(run.value("form-8962", f8962("4_federal_poverty_line"))).toBe(18_810);
    expect(run.value("form-8962", f8962("5_household_income_percent_fpl"))).toBe(186);
    expect(run.value("form-8962", f8962("7_applicable_figure"))).toBe("0.0144");
    expect(run.value("form-8962", f8962("8a_annual_contribution_amount"))).toBe(504);
    expect(run.value("form-8962", f8962("24_total_ptc"))).toBe(6496);
  });

  it("picks AK over HI and honors optional povertyLineState override without adding a missing input", () => {
    const hiOverride = buildReturn({
      wages: 35_000,
      homeState: "CA",
      extraFacts: [extraFact("health_coverage", PREMIUM_TAX_CREDIT_KEYS.povertyLineState, "HI")],
    });
    expect(hiOverride.value("form-8962", f8962("4_hawaii"))).toBe(true);
    expect(hiOverride.value("form-8962", f8962("4_federal_poverty_line"))).toBe(17_310);

    const akBeatsHi = buildReturn({
      wages: 35_000,
      homeState: "HI",
      coverage: {
        address: { street: "1 Denali Way", city: "Anchorage", state: "AK", zip: "99501" },
      },
    });
    expect(akBeatsHi.value("form-8962", f8962("4_alaska"))).toBe(true);
    expect(akBeatsHi.value("form-8962", f8962("4_federal_poverty_line"))).toBe(18_810);

    const ordinary = buildReturn({ wages: 35_000, homeState: "CA" });
    expect(ordinary.result.forms.get("form-8962")?.missingInputs).not.toContain(
      PREMIUM_TAX_CREDIT_KEYS.povertyLineState,
    );
  });
});

describe("8962-F5: Claimable as another's dependent", () => {
  it("excludes a claimable single filer from fallback must-file and allows $0 PTC if forced to file", () => {
    const fallback = buildReturn({
      wages: 20_000,
      advancePayment: 300,
      extraFacts: [extraFact("state_ca", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true)],
    });
    expect(fallback.files("form-8962")).toBe(false);

    const forced = buildReturn({
      wages: 20_000,
      advancePayment: 0,
      extraFacts: [extraFact("state_ca", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true)],
      extraDecisions: [decision("decisions.scope.must_file_8962", true)],
    });
    expect(forced.files("form-8962")).toBe(true);
    expect(forced.value("form-8962", f8962("1_tax_family_size"))).toBe(0);
    expect(forced.value("form-8962", f8962("24_total_ptc"))).toBe(0);
    expect(forced.value("form-8962", f8962("26_net_ptc"))).toBe(0);
    expect(forced.files("schedule-3")).toBe(false);
  });

  it("excludes one claimable MFJ spouse from Line 1 while keeping eligibility; excludes MFJ when both are claimable", () => {
    const oneSpouse = buildReturn({
      status: "married_filing_jointly",
      wages: 35_000,
      advancePayment: 300,
      extraFacts: [extraFact("state_ca", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, true)],
    });
    expect(oneSpouse.files("form-8962")).toBe(true);
    expect(oneSpouse.value("form-8962", f8962("1_tax_family_size"))).toBe(1);
    expect(oneSpouse.value("form-8962", f8962("4_federal_poverty_line"))).toBe(15_060);
    expect(oneSpouse.value("form-8962", f8962("24_total_ptc"))).toBeGreaterThan(0);

    const bothClaimable = buildReturn({
      status: "married_filing_jointly",
      wages: 35_000,
      advancePayment: 300,
      extraFacts: [
        extraFact("state_ca", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true),
        extraFact("state_ca", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, true),
      ],
    });
    expect(bothClaimable.files("form-8962")).toBe(false);
  });
});

describe("8962-F6: coverage that began after the 1st of a month (26 CFR 1.36B-3(c)(1), (2))", () => {
  const MARCH_ONWARD = Array.from({ length: 12 }, (_, index) =>
    index >= 2 ? { enrollmentPremium: 300, slcspPremium: 400, advancePayment: 200 } : {},
  );
  const MARCH_15 = {
    policyStartDate: "03/15/2025",
    coveredIndividuals: [{ name: "Madison Gray", startDate: "03/15/2025" }],
  };
  const eventDate = (value: boolean) =>
    extraFact("health_coverage", PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate, value);
  const missing = (run: ReturnType<typeof buildReturn>) =>
    run.result.forms.get("form-8962")?.missingInputs ?? [];
  const march = (answer?: boolean) =>
    buildReturn({
      wages: 30_000,
      monthly: MARCH_ONWARD,
      coverage: MARCH_15,
      extraFacts: answer === undefined ? [] : [eventDate(answer)],
    });

  it("without the event-date answer, March columns (a), (b) and (e) wait and the answer is asked", () => {
    const run = march();
    for (const column of ["14_col_a", "14_col_b", "14_col_e"]) {
      expect(run.value("form-8962", f8962(column))).toBeUndefined();
      expect(run.isUnsupported("form-8962", f8962(column))).toBe(false);
    }
    expect(run.value("form-8962", f8962("14_col_f"))).toBe(200);
    expect(run.value("form-8962", f8962("15_col_e"))).toBe(300);
    expect(run.value("form-8962", f8962("24_total_ptc"))).toBeUndefined();
    expect(missing(run)).toContain(PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate);
  });

  it("enrollment effective on a birth, adoption, foster placement or court-order date: March is a coverage month", () => {
    const run = march(true);
    expect(run.value("form-8962", f8962("14_col_a"))).toBe(300);
    expect(run.value("form-8962", f8962("14_col_b"))).toBe(400);
    expect(run.value("form-8962", f8962("14_col_e"))).toBe(
      run.value("form-8962", f8962("15_col_e")),
    );
    expect(missing(run)).not.toContain(PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate);
  });

  it("any other mid-month start: March is not a coverage month, -0- in (a) and (b), no credit in (e)", () => {
    const run = march(false);
    expect(run.value("form-8962", f8962("14_col_a"))).toBe(0);
    expect(run.value("form-8962", f8962("14_col_b"))).toBe(0);
    expect(run.value("form-8962", f8962("14_col_d"))).toBe(0);
    expect(run.value("form-8962", f8962("14_col_e"))).toBe(0);
    expect(run.value("form-8962", f8962("14_col_f"))).toBe(200);
    const april = run.value("form-8962", f8962("15_col_e")) as number;
    expect(run.value("form-8962", f8962("24_total_ptc"))).toBe(april * 9);
  });

  it("a January 15 start sets line 10 No and January waits for the answer", () => {
    const run = buildReturn({
      wages: 30_000,
      advancePayment: 200,
      coverage: {
        policyStartDate: "01/15/2025",
        coveredIndividuals: [{ name: "Madison Gray", startDate: "01/15/2025" }],
      },
    });
    expect(run.value("form-8962", f8962("10_use_annual_calc_no"))).toBe(true);
    expect(run.value("form-8962", f8962("12_col_a"))).toBeUndefined();
    expect(run.value("form-8962", f8962("13_col_a"))).toBe(650);
    expect(missing(run)).toContain(PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate);
  });

  it("ignores undated records, and does not ask a non-applicable MFS filer", () => {
    const undated = buildReturn({
      wages: 25_000,
      advancePayment: 500,
      coverage: {
        policyStartDate: undefined,
        coveredIndividuals: [{ name: "Madison Gray" }],
      },
    });
    expect(undated.value("form-8962", f8962("24_total_ptc"))).toBe(7800);

    const mfs = buildReturn({
      status: "married_filing_separately",
      mfsException: false,
      advancePayment: 200,
      coverage: {
        policyStartDate: "01/15/2025",
        coveredIndividuals: [{ name: "Madison Gray", startDate: "01/15/2025" }],
      },
    });
    expect(mfs.value("form-8962", f8962("24_total_ptc"))).toBe(0);
    expect(mfs.value("form-8962", f8962("29_excess_advance_ptc_repayment"))).toBe(1950);
    expect(missing(mfs)).not.toContain(PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate);
  });
});

describe("8962-F13: applicableSlcspMonthly override and no-APTC column (b) guard", () => {
  it("guards column (b) when a coverage month has $0 APTC and no SLCSP override", () => {
    const run = buildReturn({
      wages: 25_000,
      advancePayment: 0,
      extraDecisions: [decision("decisions.scope.must_file_8962", true)],
    });
    expect(run.isUnsupported("form-8962", f8962("11_col_b"))).toBe(true);
    expect(run.isBehindGap("form-8962", f8962("24_total_ptc"))).toBe(true);
  });

  it("overrides column (b) and sameEveryMonth (Mike & Susan Line 10 Example 3) and resolves no-APTC guard", () => {
    const mikeSusanMonths = Array.from({ length: 12 }, () => ({
      enrollmentPremium: 800,
      slcspPremium: 850,
      advancePayment: 200,
    }));
    const override = [
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      400,
      400,
      400,
      400,
      400,
    ];
    const run = buildReturn({
      status: "married_filing_jointly",
      wages: 40_000,
      monthly: mikeSusanMonths,
      extraFacts: [
        extraFact("health_coverage", PREMIUM_TAX_CREDIT_KEYS.applicableSlcspMonthly, override),
      ],
    });
    expect(run.value("form-8962", f8962("10_use_annual_calc_no"))).toBe(true);
    expect(run.value("form-8962", f8962("12_col_b"))).toBe(850);
    expect(run.value("form-8962", f8962("18_col_b"))).toBe(850);
    expect(run.value("form-8962", f8962("19_col_b"))).toBe(400);
    expect(run.value("form-8962", f8962("23_col_b"))).toBe(400);

    const noAptcOverridden = buildReturn({
      wages: 25_000,
      advancePayment: 0,
      extraFacts: [
        extraFact(
          "health_coverage",
          PREMIUM_TAX_CREDIT_KEYS.applicableSlcspMonthly,
          Array(12).fill(750),
        ),
      ],
      extraDecisions: [decision("decisions.scope.must_file_8962", true)],
    });
    expect(noAptcOverridden.value("form-8962", f8962("10_use_annual_calc_yes"))).toBe(true);
    expect(noAptcOverridden.value("form-8962", f8962("11_col_b"))).toBe(9000);
    expect(noAptcOverridden.value("form-8962", f8962("24_total_ptc"))).toBe(7800);
  });
});

describe("8962-F22 (already fixed): Marketplace self-employed health plan blocks AGI and Line 28/29", () => {
  it("propagates Form 7206 Marketplace gap through Schedule 1 line 26 and Form 1040 AGI to Form 8962", () => {
    const businessKey = makeBusinessFactKey("solo-consulting");
    const business: BusinessFactValue = {
      owner: "taxpayer",
      activity: "consulting",
      code: "541219",
      accountingMethod: "cash",
      materiallyParticipated: true,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 47_000,
      expenses: {},
      specifiedService: false,
    };
    const run = buildReturn({
      wages: 0,
      advancePayment: 400,
      extraFacts: [
        extraFact("self_employment", businessKey, business),
        extraFact("health_coverage", makeSelfEmployedHealthPlanFactKey("qhp"), {
          description: "Marketplace QHP",
          establishedUnder: { kind: "schedule_c", factKey: businessKey },
          healthPremiums: 6000,
          throughMarketplace: true,
        }),
      ],
    });
    expect(run.isUnsupported("schedule-1", "1.line.17")).toBe(true);
    expect(run.isBehindGap("schedule-1", "1.line.26")).toBe(true);
    expect(run.isBehindGap("form-1040", "line.11a")).toBe(true);
    expect(run.isBehindGap("form-8962", f8962("2a_modified_agi"))).toBe(true);
    expect(run.isBehindGap("form-8962", f8962("28_repayment_limitation"))).toBe(true);
    expect(run.isBehindGap("form-8962", f8962("29_excess_advance_ptc_repayment"))).toBe(true);
  });
});

describe("8962-F34: Line 2a waits or propagates gap from pass-through tax-exempt interest on Form 1040 line 2a", () => {
  it("waits on Form 8962 line 2a while a K-1's tax-exempt interest waits on Form 1040 line 2a", () => {
    const run = buildReturn({
      wages: 40_000,
      advancePayment: 400,
      extraFacts: [
        extraFact("k1", makeSCorporationK1FactKey("muni-scorp"), {
          form: "1120-S",
          entityName: "Muni S Corp",
          entityEin: "12-3456789",
          boxes: [
            { box: "16", code: "A", amount: 10_000 },
            { box: "17", code: "V" },
          ],
        }),
        extraFact("k1", makeK1HoldingFactKey("muni-scorp"), {
          owner: "taxpayer",
          materiallyParticipates: true,
        }),
      ],
      extraDecisions: [decision("decisions.scope.must_file_schedule_e", false)],
    });
    expect(run.value("form-1040", "line.11a")).toBe(40_000);
    expect(run.value("form-1040", "line.2a")).toBeUndefined();
    expect(run.value("form-8962", f8962("2a_modified_agi"))).toBeUndefined();
    expect(run.value("form-8962", f8962("24_total_ptc"))).toBeUndefined();
  });

  it("marks Form 8962 line 2a behindGap when Form 1040 line 2a has an unsupported K-1 gap", () => {
    const run = buildReturn({
      wages: 40_000,
      advancePayment: 400,
      extraFacts: [
        extraFact("k1", makeSCorporationK1FactKey("muni-scorp"), {
          form: "1120-S",
          entityName: "Muni S Corp",
          entityEin: "12-3456789",
          scheduleK3Attached: true,
          boxes: [{ box: "16", code: "A", amount: 10_000 }],
        }),
        extraFact("k1", makeK1HoldingFactKey("muni-scorp"), {
          owner: "taxpayer",
          materiallyParticipates: true,
        }),
      ],
      extraDecisions: [decision("decisions.scope.must_file_schedule_e", false)],
    });
    expect(run.isUnsupported("form-1040", "line.2a")).toBe(true);
    expect(run.isBehindGap("form-8962", f8962("2a_modified_agi"))).toBe(true);
  });
});
