/*
 * Law-audit regression tests for FTB 3807:
 * - 3807-F1: the 10-year carryover period: a sales/use tax credit with no extension is 0
 *   (decision 3807-1); with an extension, and for a hiring credit from 2015 or earlier, the
 *   stated parts say what ran out and what ends with 2025 (decision ca-1).
 * - 3807-F2: more than one LAMBRA business: the count of businesses with a carryover; two or
 *   more need separate forms (a gap).
 * - 3807-F3: locking test showing FTB 3807 line 3b and FTB 3805V line 9b2 compute together
 *   on Schedule CA (540).
 * - 3807-F10: a disregarded business entity (SMLLC) credit carryover is limited to
 *   the stated tax on the LLC's income (R&TC § 17039(g)(2)).
 * - 3807-F12: a pre-2008 LAMBRA NOL with no suspension extension is left out (decision
 *   3807-1) and one with an extension is a gap; mid-2001 designation-date guard for San
 *   Diego Naval Training Center and Tustin Legacy.
 * - 3807-F16: a LAMBRA NOL that shares its year of loss with an FTB 3805V, 3805Z or 3809 NOL
 *   stays only when the taxpayer designated it a LAMBRA NOL (decision 3807-2).
 */

import { describe, expect, it } from "vitest";
import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_ENTERPRISE_ZONE_KEYS,
  CA_LAMBRA_KEYS,
  CA_NOL_KEYS,
  CA_NOL_SUSPENSION_KEYS,
  CA_TTA_KEYS,
  type CaLambraBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { resolve3807Info } from "../../../../../src/state/ca/3807/resolveInfo.js";
import { shemerinScenario as base } from "../../../../scenarios/synthetic/shemerin/index.js";
import { tarnaScenario } from "../../../../scenarios/synthetic/tarna/index.js";

const HIRING_ORIGINATION_YEAR_KEY = CA_LAMBRA_KEYS.hiringCreditOriginationYear;
const SALES_PERIOD_KEY = CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn;
const NOL_PERIOD_KEY = CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn;

const row = (
  key: string,
  value: unknown,
  userId = base.userId,
  taxYear = base.taxYear,
  id = `f-${key}`,
): TaxFactRow => ({
  id,
  userId,
  taxYear,
  category: "other",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-07T00:00:00Z",
});

function withFacts(
  replacements: Partial<Record<string, unknown>>,
  facts: TaxFactRow[] = base.facts,
  userId = base.userId,
  taxYear = base.taxYear,
): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in replacements));
  const added = Object.entries(replacements)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(key, value, userId, taxYear));
  return [...kept, ...added];
}

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  name = "form-3807-law-audit",
) {
  const result = evaluateScenario({
    filing: { id: name, taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (fieldId: string) => {
    const formId = fieldId.split(".")[0];
    const found = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    if (!found) return { ok: false, value: undefined, unsupported: false, reason: undefined };
    const outcome = found.result as {
      ok: boolean;
      value?: unknown;
      unsupported?: boolean;
      reason?: string;
    };
    return {
      ok: outcome.ok,
      value: outcome.ok ? outcome.value : undefined,
      unsupported: outcome.unsupported === true,
      reason: outcome.reason,
    };
  };
  return {
    result,
    field,
    value: (id: string) => field(id).value,
    reason: (id: string) => field(id).reason,
    isGap: (id: string) => field(id).unsupported,
    missing: result.forms.get("form-3807")?.missingInputs ?? [],
  };
}

const f3807 = (id: string) => `form-3807.${id}`;

const SHEMERIN_BUSINESS = base.facts.find((fact) => fact.key === CA_LAMBRA_KEYS.business)
  ?.value as CaLambraBusinessFactValue;
const TARNA_BUSINESS = tarnaScenario.facts.find((fact) => fact.key === CA_LAMBRA_KEYS.business)
  ?.value as CaLambraBusinessFactValue;

/* Unexpired hiring-only baseline for credit tests on shemerin. */
const unexpiredHiringFacts = (extra: Partial<Record<string, unknown>> = {}) =>
  withFacts({
    [CA_LAMBRA_KEYS.hiringCreditCarryover]: 11_000,
    [HIRING_ORIGINATION_YEAR_KEY]: 2016,
    [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover]: 0,
    ...extra,
  });

const PARTS = (expired: number, endsIn2025: number) => ({ expired, endsIn2025 });

describe("3807-F1: 10-year LAMBRA credit carryover periods by stated parts", () => {
  it("asks the parts of a sales or use tax credit whose period a credit limitation extended", () => {
    const facts = unexpiredHiringFacts({
      [CA_LAMBRA_KEYS.hiringCreditCarryover]: 2_000,
      [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover]: 9_000,
      [SALES_PERIOD_KEY]: true,
    });
    const run = evaluate(facts, base.decisions, "3807-f1-sales-asks-parts");
    expect(run.missing).toContain(CA_LAMBRA_KEYS.salesUseTaxCreditPeriodParts);
    expect(run.value(f3807("0.line.1b_sales_use_tax_credit_carryover"))).toBeUndefined();
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("takes the part an extension kept: $4,000 ran out, $3,000 ends with 2025", () => {
    const facts = unexpiredHiringFacts({
      [CA_LAMBRA_KEYS.hiringCreditCarryover]: 2_000,
      [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover]: 9_000,
      [SALES_PERIOD_KEY]: true,
      [CA_LAMBRA_KEYS.salesUseTaxCreditPeriodParts]: PARTS(4_000, 3_000),
    });
    const run = evaluate(facts, base.decisions, "3807-f1-sales-parts");
    expect(run.value(f3807("1.line.9b_sales_use_tax_credit_carryover_col_b"))).toBe(5_000);
    // Line 7 is $6,095: the $2,000 hiring credit, then $4,095 of the sales or use tax credit.
    expect(run.value(f3807("0.line.1b_sales_use_tax_credit_carryover"))).toBe(4_095);
    // The $3,000 ending with 2025 is used first: $905 carries on.
    expect(run.value(f3807("1.line.9b_sales_use_tax_credit_carryover_col_g"))).toBe(905);
  });

  it("asks for hiringCreditOriginationYear when hiring carryover > 0 and waits", () => {
    const facts = unexpiredHiringFacts({ [HIRING_ORIGINATION_YEAR_KEY]: null });
    const run = evaluate(facts, base.decisions, "3807-f1-missing-origin-year");
    expect(run.missing).toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(pendingInputs(run.result).pendingFacts).toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBeUndefined();
    expect(run.value(f3807("0.line.1d_credit_elected_refundable"))).toBeUndefined();
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("does not ask for hiringCreditOriginationYear on an NOL-only return", () => {
    const run = evaluate(tarnaScenario.facts, tarnaScenario.decisions, "3807-f1-nol-only");
    expect(run.missing).not.toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(pendingInputs(run.result).pendingFacts).not.toContain(HIRING_ORIGINATION_YEAR_KEY);
  });

  it("asks the parts of a hiring credit from 2014 and leaves out the part that ran out", () => {
    const waits = evaluate(
      unexpiredHiringFacts({ [HIRING_ORIGINATION_YEAR_KEY]: 2014 }),
      base.decisions,
      "3807-f1-hiring-2014-asks",
    );
    expect(waits.missing).toContain(CA_LAMBRA_KEYS.hiringCreditPeriodParts);
    expect(waits.value("form-540.line.43_credit_amount")).toBeUndefined();
    const facts = unexpiredHiringFacts({
      [HIRING_ORIGINATION_YEAR_KEY]: 2014,
      [CA_LAMBRA_KEYS.hiringCreditPeriodParts]: PARTS(5_000, 2_000),
    });
    const run = evaluate(facts, base.decisions, "3807-f1-hiring-2014");
    expect(run.value(f3807("1.line.8b_hiring_credit_carryover_col_b"))).toBe(6_000);
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBe(6_000);
    expect(run.value("form-540.line.43_credit_amount")).toBe(6_000);
    expect(run.value(f3807("1.line.8b_hiring_credit_carryover_col_g"))).toBe(0);
  });

  it("a 2015 hiring credit: the part ending with 2025 that 2025 does not use leaves column (g)", () => {
    const facts = unexpiredHiringFacts({
      [HIRING_ORIGINATION_YEAR_KEY]: 2015,
      [CA_LAMBRA_KEYS.hiringCreditPeriodParts]: PARTS(0, 8_000),
    });
    const run = evaluate(facts, base.decisions, "3807-f1-hiring-2015-partial");
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBe(6_095);
    expect(run.value("form-540.line.43_credit_amount")).toBe(6_095);
    // $11,000 less $6,095 used less the $1,905 of 2015 credit left unused.
    expect(run.value(f3807("1.line.8b_hiring_credit_carryover_col_g"))).toBe(3_000);
  });
});

const COUNT_KEY = CA_LAMBRA_KEYS.businessesWithCarryover;

describe("3807-F2: more than one LAMBRA business", () => {
  it("asks how many businesses carry a credit or NOL, and the carryovers wait", () => {
    const facts = unexpiredHiringFacts({
      [CA_LAMBRA_KEYS.business]: { ...SHEMERIN_BUSINESS, multipleBusinesses: true },
    });
    const run = evaluate(facts, base.decisions, "3807-f2-asks-count");
    expect(run.missing).toContain(COUNT_KEY);
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBeUndefined();
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("one business with a carryover: one form, figured as for a single business", () => {
    const single = evaluate(unexpiredHiringFacts(), base.decisions, "3807-f2-single");
    const facts = unexpiredHiringFacts({
      [CA_LAMBRA_KEYS.business]: { ...SHEMERIN_BUSINESS, multipleBusinesses: true },
      [COUNT_KEY]: 1,
    });
    const run = evaluate(facts, base.decisions, "3807-f2-count-1");
    expect(run.missing).not.toContain(COUNT_KEY);
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBe(6_095);
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBe(
      single.value(f3807("0.line.1a_hiring_credit_carryover")),
    );
  });

  it("two businesses with carryovers: separate forms are a gap", () => {
    const facts = unexpiredHiringFacts({
      [CA_LAMBRA_KEYS.business]: { ...SHEMERIN_BUSINESS, multipleBusinesses: true },
      [COUNT_KEY]: 2,
    });
    const run = evaluate(facts, base.decisions, "3807-f2-flag-credits");
    expect(run.isGap(f3807("0.line.1a_hiring_credit_carryover"))).toBe(true);
    expect(run.reason(f3807("0.line.1a_hiring_credit_carryover"))).toMatch(
      /separate form FTB 3807/i,
    );
    expect(run.isGap(f3807("0.line.2_average_apportionment_percentage"))).toBe(true);
    expect(run.isGap(f3807("1.line.7_lambra_income_limitation"))).toBe(true);
    expect(run.isGap("schedule-p.2.part3.6_credit_amount_col_a")).toBe(true);
    expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("detects a second ca_lambra.business fact and asks the count", () => {
    const secondBusiness: CaLambraBusinessFactValue = {
      businessName: "Harbor Marine Works",
      businessAddress: "100 Pier Ave, Vallejo, CA 94592",
      lambraName: "Mare Island",
      operatesBusiness: false,
    };
    // Keyed second business survives evaluateScenario's supersede-by-key step.
    const second = row(
      `${CA_LAMBRA_KEYS.business}.mare-island`,
      secondBusiness,
      base.userId,
      base.taxYear,
      "f-second-lambra",
    );
    const run = evaluate([...unexpiredHiringFacts(), second], base.decisions, "3807-f2-two-facts");
    expect(run.missing).toContain(COUNT_KEY);
    const two = evaluate(
      [...unexpiredHiringFacts({ [COUNT_KEY]: 2 }), second],
      base.decisions,
      "3807-f2-two-facts-two",
    );
    expect(two.reason(f3807("0.line.1a_hiring_credit_carryover"))).toMatch(
      /separate form FTB 3807/i,
    );

    // Direct resolve3807Info call also detects duplicate ca_lambra.business rows.
    const duplicateInputs = makeResolverInputs({
      facts: [
        ...unexpiredHiringFacts({ [COUNT_KEY]: 2 }),
        row(CA_LAMBRA_KEYS.business, secondBusiness, base.userId, base.taxYear, "f-dup-lambra"),
      ],
      decisions: base.decisions,
    });
    expect(resolve3807Info(duplicateInputs).lambraMultipleBusinesses).toBe(true);
  });

  it("propagates the separate-forms gap to Part III and Schedule CA line 9b3 on an NOL return", () => {
    const facts = withFacts(
      {
        [CA_LAMBRA_KEYS.business]: { ...TARNA_BUSINESS, multipleBusinesses: true },
        [COUNT_KEY]: 2,
      },
      tarnaScenario.facts,
      tarnaScenario.userId,
      tarnaScenario.taxYear,
    );
    const run = evaluate(facts, tarnaScenario.decisions, "3807-f2-nol");
    expect(run.isGap(f3807("0.line.3b_nol_deduction_current_year"))).toBe(true);
    expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
  });
});

describe("3807-F3: FTB 3807 line 3b and FTB 3805V line 9b2 compute together on Schedule CA", () => {
  it("computes FTB 3807 line 3b on line 9b3 before FTB 3805V MTI and line 9b2", () => {
    const facts = [
      ...tarnaScenario.facts,
      row(
        CA_NOL_KEYS.priorYearCarryovers,
        [{ yearOfLoss: 2018, type: "GEN", initialLoss: 30_000, carryoverFrom2024: 15_000 }],
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
    ];
    const run = evaluate(facts, tarnaScenario.decisions, "3807-f3-with-3805v");
    expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBe(54_000);
    expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBe(54_000);
    /*
     * Tarna federal AGI is 83,642 (90,000 − 6,358 half SE tax); after line 9b3 (54,000) and
     * standard deduction (5,706), FTB 3805V MTI is 23,936, so all 15,000 of the 2018 general
     * NOL is deducted on line 9b2.
     */
    expect(run.value("form-3805v.2.part2.6_modified_taxable_income")).toBe(23_936);
    expect(run.value("schedule-ca.2.line.b9b2_subtractions")).toBe(15_000);
    expect(run.value("schedule-ca.2.line.b10_subtractions")).toBe(69_000);
    expect(run.value("form-540.line.14_ca_adjustments_subtractions")).toBe(69_000);
  });
});

/*
 * The limit on a LAMBRA credit carryover of a business that is a disregarded
 * single member LLC (ca-3807-booklet-2025::sec::schedule-z-computation-of-credit-carryover-limitations::b03;
 * ca-rtc-2025::sec::s17039::g-2): the stated tax on the LLC's income caps
 * Schedule P (540) column (b) and line 1a.
 */
describe("3807-F10: a disregarded business entity (SMLLC) credit carryover limitation", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTaxes = (...taxes: number[]) =>
    taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome }));
  const llcBusiness = { ...SHEMERIN_BUSINESS, throughDisregardedEntity: true };
  const LINE_1A = f3807("0.line.1a_hiring_credit_carryover");
  const usedOf = (taxes?: number[]) => {
    const extra = taxes === undefined ? {} : { [LLC_KEY]: llcTaxes(...taxes) };
    const facts = unexpiredHiringFacts({ [CA_LAMBRA_KEYS.business]: llcBusiness, ...extra });
    return evaluate(facts, base.decisions, "3807-f10-smllc");
  };
  const direct = () => evaluate(unexpiredHiringFacts(), base.decisions, "3807-f10-direct");

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = usedOf();
    expect(run.missing).toEqual([LLC_KEY]);
    expect(run.isGap(LINE_1A)).toBe(false);
    expect(run.value(LINE_1A)).toBeUndefined();
  });

  it("takes only the tax on the LLC's income when it is below the credit", () => {
    const whole = direct().value(LINE_1A) as number;
    expect(whole).toBeGreaterThan(1_000);
    const run = usedOf([1_000]);
    expect(run.missing).toEqual([]);
    expect(run.value(LINE_1A)).toBe(1_000);
    expect(run.value("form-540.line.43_credit_amount")).toBe(1_000);
  });

  it("takes the credit as before when the tax on the LLC's income is above it", () => {
    expect(usedOf([1_000_000]).value(LINE_1A)).toBe(direct().value(LINE_1A));
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = usedOf([1_000, 500]);
    expect(run.reason(LINE_1A)).toContain("more than one disregarded single member LLC");
  });

  it("does not block an NOL-only return when throughDisregardedEntity is true and credits are 0", () => {
    const facts = withFacts(
      { [CA_LAMBRA_KEYS.business]: { ...TARNA_BUSINESS, throughDisregardedEntity: true } },
      tarnaScenario.facts,
      tarnaScenario.userId,
      tarnaScenario.taxYear,
    );
    const run = evaluate(facts, tarnaScenario.decisions, "3807-f10-nol-only");
    expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBe(54_000);
    expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBe(54_000);
  });
});

describe("3807-F12: pre-2008 15-year LAMBRA NOL carryover expiration and mid-2001 designation guards", () => {
  it("guards a pre-2008 LAMBRA NOL carryover (2005) whose period a suspension extended", () => {
    const facts = withFacts(
      {
        [CA_LAMBRA_KEYS.nolCarryovers]: [{ yearOfLoss: 2005, carryover: 40_000 }],
        [NOL_PERIOD_KEY]: true,
      },
      tarnaScenario.facts,
      tarnaScenario.userId,
      tarnaScenario.taxYear,
    );
    const run = evaluate(facts, tarnaScenario.decisions, "3807-f12-2005");
    expect(run.isGap(f3807("0.line.3a_nol_carryover_prior_years"))).toBe(true);
    expect(run.isGap(f3807("0.line.3b_nol_deduction_current_year"))).toBe(true);
    expect(run.isGap(f3807("0.line.3c_nol_carryover_future_years"))).toBe(true);
    expect(run.reason(f3807("0.line.3b_nol_deduction_current_year"))).toMatch(
      /15-year|before 2008/i,
    );
    expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
  });

  it("guards a 2007 LAMBRA NOL carryover, while allowing a 2008 20-year NOL carryover", () => {
    const expired = evaluate(
      withFacts(
        {
          [CA_LAMBRA_KEYS.nolCarryovers]: [{ yearOfLoss: 2007, carryover: 10_000 }],
          [NOL_PERIOD_KEY]: true,
        },
        tarnaScenario.facts,
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
      tarnaScenario.decisions,
      "3807-f12-2007",
    );
    expect(expired.isGap(f3807("0.line.3b_nol_deduction_current_year"))).toBe(true);

    const allowed = evaluate(
      withFacts(
        { [CA_LAMBRA_KEYS.nolCarryovers]: [{ yearOfLoss: 2008, carryover: 10_000 }] },
        tarnaScenario.facts,
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
      tarnaScenario.decisions,
      "3807-f12-2008",
    );
    expect(allowed.value(f3807("0.line.3b_nol_deduction_current_year"))).toBe(10_000);
    expect(allowed.value("schedule-ca.2.line.b9b3_subtractions")).toBe(10_000);
  });

  it("separately flags a 2001 LAMBRA NOL for mid-2001 designated LAMBRAs (Tustin Legacy and San Diego NTC)", () => {
    for (const lambraName of ["Tustin Legacy", "San Diego Naval Training Center"]) {
      const facts = withFacts(
        {
          [CA_LAMBRA_KEYS.business]: { ...TARNA_BUSINESS, lambraName },
          [CA_LAMBRA_KEYS.nolCarryovers]: [{ yearOfLoss: 2001, carryover: 15_000 }],
          [NOL_PERIOD_KEY]: true,
        },
        tarnaScenario.facts,
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      );
      const run = evaluate(facts, tarnaScenario.decisions, `3807-f12-2001-${lambraName}`);
      expect(run.isGap(f3807("0.line.3b_nol_deduction_current_year"))).toBe(true);
      expect(run.reason(f3807("0.line.3b_nol_deduction_current_year"))).toMatch(/designation/i);
      expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
    }
  });
});

/* Tarna's LAMBRA NOL rows, the 2011 row with its designation (decision 3807-2). */
const tarnaNolsDesignated = (designatedLambraNol: boolean) => [
  { yearOfLoss: 2012, carryover: 50_000 },
  { yearOfLoss: 2011, carryover: 20_000, designatedLambraNol },
];

describe("3807-F16: a LAMBRA NOL that shares its year with another NOL (decision 3807-2)", () => {
  const otherNols: Array<[string, string, unknown]> = [
    [
      "FTB 3805V",
      CA_NOL_KEYS.priorYearCarryovers,
      [{ yearOfLoss: 2011, type: "GEN", initialLoss: 20_000, carryoverFrom2024: 20_000 }],
    ],
    ["FTB 3805Z", CA_ENTERPRISE_ZONE_KEYS.nolCarryovers, [{ yearOfLoss: 2011, amount: 6_000 }]],
    ["FTB 3809", CA_TTA_KEYS.nolCarryovers, { rows: [{ lossYear: 2011, carryover: 9_000 }] }],
  ];

  for (const [form, key, value] of otherNols) {
    it(`asks the designation of the shared year with a ${form} NOL, and line 3b waits`, () => {
      const other = row(key, value, tarnaScenario.userId, tarnaScenario.taxYear);
      const run = evaluate(
        [...tarnaScenario.facts, other],
        tarnaScenario.decisions,
        `3807-f16-${key}`,
      );
      expect(run.missing).toContain(CA_LAMBRA_KEYS.nolCarryovers);
      expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBeUndefined();
    });
  }

  it("designated a LAMBRA NOL: the 2011 row stays, line 3b $54,000 as before", () => {
    const facts = [
      ...withFacts(
        { [CA_LAMBRA_KEYS.nolCarryovers]: tarnaNolsDesignated(true) },
        tarnaScenario.facts,
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
      row(
        CA_ENTERPRISE_ZONE_KEYS.nolCarryovers,
        [{ yearOfLoss: 2011, amount: 6_000 }],
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
    ];
    const run = evaluate(facts, tarnaScenario.decisions, "3807-f16-lambra");
    expect(run.missing).not.toContain(CA_LAMBRA_KEYS.nolCarryovers);
    expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBe(54_000);
  });

  it("designated another category: the 2011 row is left out, line 3b $50,000", () => {
    const facts = [
      ...withFacts(
        { [CA_LAMBRA_KEYS.nolCarryovers]: tarnaNolsDesignated(false) },
        tarnaScenario.facts,
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
      row(
        CA_TTA_KEYS.nolCarryovers,
        { rows: [{ lossYear: 2011, carryover: 9_000 }] },
        tarnaScenario.userId,
        tarnaScenario.taxYear,
      ),
    ];
    const run = evaluate(facts, tarnaScenario.decisions, "3807-f16-other");
    expect(run.value(f3807("0.line.3a_nol_carryover_prior_years"))).toBe(50_000);
    expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBe(50_000);
  });
});

describe("3807-F1 and 3807-F12: carryovers past their period (decision 3807-1)", () => {
  const tarna = (replacements: Partial<Record<string, unknown>>) =>
    withFacts(replacements, tarnaScenario.facts, tarnaScenario.userId, tarnaScenario.taxYear);
  const oldAndNewLosses = [
    { yearOfLoss: 2005, carryover: 40_000 },
    { yearOfLoss: 2011, carryover: 20_000 },
  ];

  it("asks whether a credit limitation extended a sales or use tax credit, and waits", () => {
    const facts = unexpiredHiringFacts({ [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover]: 9_000 });
    const run = evaluate(facts, base.decisions, "3807-f1-sales-asks");
    expect(run.missing).toContain(SALES_PERIOD_KEY);
    expect(run.value(f3807("0.line.1b_sales_use_tax_credit_carryover"))).toBeUndefined();
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("claims none of an expired sales or use tax credit: line 9B column (b) is 0", () => {
    const facts = unexpiredHiringFacts({
      [CA_LAMBRA_KEYS.hiringCreditCarryover]: 2_000,
      [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover]: 9_000,
      [SALES_PERIOD_KEY]: false,
    });
    const run = evaluate(facts, base.decisions, "3807-f1-sales-expired");
    expect(run.missing).not.toContain(SALES_PERIOD_KEY);
    expect(run.value(f3807("1.line.9b_sales_use_tax_credit_carryover_col_b"))).toBe(0);
    expect(run.value(f3807("1.line.9b_sales_use_tax_credit_carryover_col_g"))).toBe(0);
    expect(run.value(f3807("0.line.1b_sales_use_tax_credit_carryover"))).toBe(0);
    expect(run.value(f3807("0.line.1a_hiring_credit_carryover"))).toBe(2_000);
    expect(run.value("form-540.line.43_credit_amount")).toBe(2_000);
  });

  it("asks whether a suspension extended a loss from before 2008, and waits", () => {
    const run = evaluate(
      tarna({ [CA_LAMBRA_KEYS.nolCarryovers]: oldAndNewLosses }),
      tarnaScenario.decisions,
      "3807-f12-asks",
    );
    expect(run.missing).toContain(NOL_PERIOD_KEY);
    expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBeUndefined();
  });

  it("does not ask with no loss from before 2008", () => {
    const run = evaluate(tarnaScenario.facts, tarnaScenario.decisions, "3807-f12-not-asked");
    expect(run.missing).not.toContain(NOL_PERIOD_KEY);
  });

  it("leaves an expired loss from before 2008 out of Worksheet II", () => {
    const run = evaluate(
      tarna({ [CA_LAMBRA_KEYS.nolCarryovers]: oldAndNewLosses, [NOL_PERIOD_KEY]: false }),
      tarnaScenario.decisions,
      "3807-f12-expired",
    );
    expect(run.value(f3807("0.line.3a_nol_carryover_prior_years"))).toBe(20_000);
    expect(run.value(f3807("0.line.3b_nol_deduction_current_year"))).toBe(20_000);
    expect(run.value(f3807("0.line.3c_nol_carryover_future_years"))).toBe(0);
    expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBe(20_000);
  });
});
