/*
 * FTB 3808 on a whole return: who files, what it asks, the investor's items,
 * the credit limits through Schedule P (540) Section A2, the order with the
 * other Section A2 credits, Form 540 lines 43 to 45, Schedule S line 2, the
 * gaps, and "no facts, nothing changes". The synthetic jarid scenario is the
 * base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_FILING_STATUS_KEY,
  CA_HOMELESS_HIRING_KEYS,
  CA_LAMBRA_KEYS,
  CA_MEA_KEYS,
  SPOUSE_KEYS,
  makeCaFilmCreditFactKey,
  type CaFilmCreditFactValue,
  type CaMeaBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { meaCreditOffered } from "../../../../../src/state/ca/3808/figures.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { jaridScenario as base } from "../../../../scenarios/synthetic/jarid/index.js";
import { shemerinScenario } from "../../../../scenarios/synthetic/shemerin/index.js";

const MEA_KEYS: string[] = Object.values(CA_MEA_KEYS);

const row = (key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category: "other",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

/* The base facts with some facts replaced; null leaves a key unstated. */
function withFacts(changes: Partial<Record<string, unknown>>, facts = base.facts): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(key, value));
  return [...kept, ...added];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3808-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const form = (id: string) => value("form-3808", id);
  const form540 = (id: string) => value("form-540", `line.${id}`);
  const scheduleP = (id: string) => value("schedule-p", `2.part3.${id}`);
  const missing = result.forms.get("form-3808")?.missingInputs ?? [];
  return { files, field, value, form, form540, scheduleP, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

const BUSINESS = base.facts.find((fact) => fact.key === CA_MEA_KEYS.business)
  ?.value as CaMeaBusinessFactValue;

describe("FTB 3808 who files", () => {
  it("files with jarid's carryover and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3808")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("does not file when the carryover is 0, and Form 540 keeps only the other state credit", () => {
    const run = evaluate(withFacts({ [CA_MEA_KEYS.hiringCreditCarryover]: 0 }));
    expect(run.files("form-3808")).toBe(false);
    expect(run.form540("43_credit_name")).toBe("Other State Tax");
    expect(run.form540("44_credit_name")).toBeUndefined();
  });

  it("files with the business alone and asks for the carryover", () => {
    const run = evaluate(withFacts({ [CA_MEA_KEYS.hiringCreditCarryover]: null }));
    expect(run.files("form-3808")).toBe(true);
    expect(run.missing).toEqual([CA_MEA_KEYS.hiringCreditCarryover]);
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBeUndefined();
  });

  it("asks for the business and the income rows when they are missing", () => {
    const run = evaluate(
      withFacts({ [CA_MEA_KEYS.business]: null, [CA_MEA_KEYS.businessIncome]: null }),
    );
    expect(run.missing).toEqual([CA_MEA_KEYS.business, CA_MEA_KEYS.businessIncome]);
    expect(run.form("1.line.5_mea_business_income_limitation")).toBeUndefined();
  });

  it("asks for the business when an operator leaves out the SIC code, item G or Section A", () => {
    for (const business of [
      { ...BUSINESS, sicCode: "" },
      { ...BUSINESS, grossReceipts: undefined },
      { ...BUSINESS, property: undefined, payroll: undefined },
    ]) {
      expect(evaluate(withFacts({ [CA_MEA_KEYS.business]: business })).missing).toEqual([
        CA_MEA_KEYS.business,
      ]);
    }
  });

  it("the explicit decision still wins", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_3808", false));
    expect(run.files("form-3808")).toBe(false);
  });
});

describe("FTB 3808 lines on jarid", () => {
  it("fills every credit line from Schedule Z and Schedule P line 6", () => {
    const run = evaluate(base.facts);
    expect(run.form("0.line.2_average_apportionment_percentage")).toBe("0.7500");
    expect(run.form("1.line.1_trade_or_business_income")).toBe(101_250);
    expect(run.form("1.line.4a_tax_on_mea_income")).toBe(5_855);
    expect(run.form("1.line.4b_tax_from_return")).toBe(8_719);
    expect(run.form("1.line.5_mea_business_income_limitation")).toBe(5_855);
    expect(run.scheduleP("6_credit_code")).toBe("211");
    expect(run.scheduleP("6_credit_amount_col_a")).toBe(5_855);
    expect(run.scheduleP("6_credit_used_col_b")).toBe(5_453);
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBe(5_453);
    expect(run.form("1.line.6b_hiring_credit_carryover_col_g")).toBe(6_547);
    expect(run.form("0.line.1b_credit_elected_refundable")).toBeUndefined();
    expect(run.form540("43_credit_code")).toBe("211");
    expect(run.form540("43_credit_amount")).toBe(5_453);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(3_266);
  });

  it("an investor completes items A to D only; with no Section A line 2 is blank", () => {
    const investor = {
      ...BUSINESS,
      operatesBusiness: false,
      property: undefined,
      payroll: undefined,
    };
    const run = evaluate(
      withFacts({
        [CA_MEA_KEYS.business]: investor,
        [CA_MEA_KEYS.businessIncome]: [
          {
            line: "pass_through",
            description: "Imperial Forge LLC",
            amount: 40_000,
            percentage: 0.5,
          },
        ],
      }),
    );
    expect(run.missing).toEqual([]);
    expect(run.form("0.header.d_mea_name")).toBe("Calexico");
    expect(run.form("0.header.sic_code")).toBe("3441");
    expect(run.form("0.header.e_principal_business_activity_code")).toBeUndefined();
    expect(run.form("0.header.g_gross_annual_receipts")).toBeUndefined();
    expect(run.form("0.line.2_average_apportionment_percentage")).toBeUndefined();
    expect(run.form("1.line.1_trade_or_business_income")).toBe(20_000);
  });

  it("a business wholly within the former MEA prints 1.0000 and takes all its income", () => {
    const run = evaluate(
      withFacts({ [CA_MEA_KEYS.business]: { ...BUSINESS, whollyWithinMea: true } }),
    );
    expect(run.form("0.line.2_average_apportionment_percentage")).toBe("1.0000");
    expect(run.form("1.line.1_trade_or_business_income")).toBe(135_000);
  });

  it("a loss on line 14 leaves line 1 at 0, and the whole carryover goes forward", () => {
    const run = evaluate(
      withFacts({
        [CA_MEA_KEYS.businessIncome]: [
          { line: "schedule_c", description: "Vellacourt Steel Works", amount: -20_000 },
        ],
      }),
    );
    expect(run.form("1.line.1_trade_or_business_income")).toBe(0);
    expect(run.form("1.line.5_mea_business_income_limitation")).toBe(0);
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBe(0);
    expect(run.form("1.line.6b_hiring_credit_carryover_col_g")).toBe(12_000);
    expect(run.form540("43_credit_name")).toBe("Other State Tax");
  });
});

describe("Schedule P (540) Section A2 order (decision 3808-1)", () => {
  const lambraFacts = [
    row(CA_LAMBRA_KEYS.business, {
      businessName: "Vellacourt Steel Works",
      businessAddress: "1290 Industrial Way, Calexico, CA 92231",
      lambraName: "Tustin Legacy",
      operatesBusiness: false,
    }),
    row(CA_LAMBRA_KEYS.businessIncome, [
      { line: "pass_through", description: "Legacy Partners", amount: 50_000, percentage: 1 },
    ]),
    row(CA_LAMBRA_KEYS.hiringCreditCarryover, 1_000),
    row(CA_LAMBRA_KEYS.hiringCreditOriginationYear, 2016),
    row(CA_LAMBRA_KEYS.salesUseTaxCreditCarryover, 0),
    row(CA_LAMBRA_KEYS.nolCarryovers, []),
  ];

  it("the LAMBRA credit (198, ten years, printed first) takes line 6 and the MEA credit line 7", () => {
    const run = evaluate([...base.facts, ...lambraFacts]);
    expect(run.scheduleP("6_credit_code")).toBe("198");
    expect(run.scheduleP("7_credit_code")).toBe("211");
    expect(run.scheduleP("7_credit_used_col_b")).toBe(
      run.form("0.line.1a_hiring_credit_carryover"),
    );
  });

  it("the MEA credit (limited) takes line 6 before the disabled access credit (205, unlimited)", () => {
    const run = evaluate([...base.facts, row(CA_DISABLED_ACCESS_KEYS.carryover, 300)]);
    expect(run.scheduleP("6_credit_code")).toBe("211");
    expect(run.scheduleP("7_credit_code")).toBe("205");
    // The MEA credit uses the whole tax over TMT; the disabled access credit gets none.
    expect(run.scheduleP("7_credit_used_col_b")).toBe(0);
  });
});

describe("FTB 3808 gaps", () => {
  it("a Form 540NR return is a gap on the credit lines", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_540nr", true));
    const result = run.field("form-3808", "1.line.5_mea_business_income_limitation");
    expect(run.files("form-3808")).toBe(true);
    expect(reasonOf(result)).toContain("540NR");
  });

  it("a disregarded entity is a gap, and Form 540 does not drop the credit in silence", () => {
    const run = evaluate(
      withFacts({ [CA_MEA_KEYS.business]: { ...BUSINESS, throughDisregardedEntity: true } }),
    );
    expect(isGap(run.field("form-3808", "1.line.5_mea_business_income_limitation"))).toBe(true);
    expect(isGap(run.field("form-540", "line.47_total_credits"))).toBe(true);
  });

  it("with Schedule P decided off, line 1a and Form 540 line 43 are gaps", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_schedule_p", false));
    expect(reasonOf(run.field("form-3808", "0.line.1a_hiring_credit_carryover"))).toContain(
      "Schedule P",
    );
    expect(isGap(run.field("form-540", "line.43_credit_amount"))).toBe(true);
  });

  it("above $5,000,000 of tax the credit offered is a gap", () => {
    const info = {
      mustFile: {
        "form-3808": { ok: true, value: true },
        "form-540": { ok: true, value: true },
      },
      filingStatus: "single",
      meaBusiness: { sicCode: "3441" },
      meaBusinessIncome: 50_000_000,
      meaHiringCarryover: 1_000,
    };
    const read = (id: string) =>
      id === "form-540.line.35_total_tax_after_credits" ? 5_000_001 : undefined;
    expect(isGap(meaCreditOffered(read, info as never))).toBe(true);
    const atLimit = (id: string) =>
      id === "form-540.line.35_total_tax_after_credits" ? 5_000_000 : undefined;
    expect(meaCreditOffered(atLimit, info as never)).toBe(1_000);
  });
});

describe("no MEA facts, nothing changes", () => {
  it("jarid without the MEA facts files no FTB 3808 and no Schedule P line 6", () => {
    const run = evaluate(base.facts.filter((fact) => !MEA_KEYS.includes(fact.key)));
    expect(run.files("form-3808")).toBe(false);
    expect(run.form540("43_credit_name")).toBe("Other State Tax");
    const otherState = run.form540("43_credit_amount") as number;
    expect(run.form540("48_tax_after_credits")).toBe(8_719 - otherState);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBeUndefined();
  });

  it("shemerin, a LAMBRA return, keeps code 198 on line 6 and files no FTB 3808", () => {
    const run = evaluate(shemerinScenario.facts, shemerinScenario.decisions);
    expect(run.files("form-3808")).toBe(false);
    expect(run.scheduleP("6_credit_code")).toBe("198");
    expect(run.scheduleP("6_credit_used_col_b")).toBe(6_095);
  });
});

describe("law audit: 3808-F1 (the 10-year carryover period by stated parts, decision ca-1)", () => {
  it("asks the parts when a carryover includes a pre-2016 credit, and the credit waits", () => {
    const run = evaluate([...base.facts, row(CA_MEA_KEYS.carryoverPre2016, true)]);
    expect(run.missing).toContain(CA_MEA_KEYS.hiringCreditPeriodParts);
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBeUndefined();
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
  });

  it("$12,000 with $4,000 run out and $6,000 ending with 2025: column (b) $8,000, column (g) $2,000", () => {
    const run = evaluate([
      ...base.facts,
      row(CA_MEA_KEYS.carryoverPre2016, true),
      row(CA_MEA_KEYS.hiringCreditPeriodParts, { expired: 4_000, endsIn2025: 6_000 }),
    ]);
    expect(run.missing).toEqual([]);
    expect(run.form("1.line.6b_hiring_credit_carryover_col_b")).toBe(8_000);
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBe(5_453);
    // $8,000 less $5,453 used less the $547 of 2015 credit left unused.
    expect(run.form("1.line.6b_hiring_credit_carryover_col_g")).toBe(2_000);
  });

  it("allows a post-2015 carryover when carryover_pre_2016 is false, and ignores the flag when carryover is 0", () => {
    const post2015 = evaluate([...base.facts, row(CA_MEA_KEYS.carryoverPre2016, false)]);
    expect(post2015.missing).toEqual([]);
    expect(post2015.form("0.line.1a_hiring_credit_carryover")).toBe(5_453);

    const zeroCarryover = evaluate(
      withFacts({ [CA_MEA_KEYS.hiringCreditCarryover]: 0, [CA_MEA_KEYS.carryoverPre2016]: true }),
    );
    expect(zeroCarryover.files("form-3808")).toBe(false);
  });
});

describe("law audit: 3808-F2 (California header name on RDP and divergent-status returns)", () => {
  it("prints both partners' names on a joint California RDP return filed Single federally", () => {
    const run = evaluate([
      ...base.facts,
      { ...row(CA_FILING_STATUS_KEY, "married_filing_jointly"), category: "filing_status" },
      { ...row(SPOUSE_KEYS.firstName, "Morgan"), category: "identity" },
      { ...row(SPOUSE_KEYS.lastName, "Vellacourt"), category: "identity" },
    ]);
    expect(run.form("0.header.name_shown_on_return")).toBe("Jarid Vellacourt & Morgan Vellacourt");
    expect(isGap(run.field("form-3808", "0.line.1a_hiring_credit_carryover"))).toBe(true);
  });

  it("prints only the primary taxpayer's name when filing MFJ federally and MFS in California", () => {
    const run = evaluate(
      [
        ...base.facts,
        { ...row(CA_FILING_STATUS_KEY, "married_filing_separately"), category: "filing_status" },
        { ...row(SPOUSE_KEYS.firstName, "Morgan"), category: "identity" },
        { ...row(SPOUSE_KEYS.lastName, "Vellacourt"), category: "identity" },
      ],
      withDecision("decisions.scope.filing_status", "married_filing_jointly"),
    );
    expect(run.form("0.header.name_shown_on_return")).toBe("Jarid Vellacourt");
  });
});

describe("law audit: 3808-F3 (Schedule P Section A2 line 9)", () => {
  const film = (
    certificateNumber: number,
    carryoverFromPriorYear: number,
  ): CaFilmCreditFactValue => ({
    certificateNumber,
    yearIssued: 2023,
    copyrightRegistrationNumber: `PAu-${certificateNumber}`,
    source: "generated",
    credit: 0,
    carryoverFromPriorYear,
  });

  it("places code 211 on Schedule P (540) Section A2 line 9 when three Section A2 credits precede it", () => {
    const run = evaluate([
      ...base.facts,
      row(makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row(makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row(CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ]);
    expect(run.scheduleP("6_credit_code")).toBe("223");
    expect(run.scheduleP("7_credit_code")).toBe("237");
    expect(run.scheduleP("8_credit_code")).toBe("244");
    expect(run.scheduleP("9_credit_code")).toBe("211");
    expect(run.scheduleP("9_credit_amount_col_a")).toBe(5_855);
    expect(run.scheduleP("9_credit_used_col_b")).toBe(4_853);
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBe(4_853);
    expect(run.form("1.line.6b_hiring_credit_carryover_col_g")).toBe(7_147);
    // 100 + 200 + 300 + 4,853 (Section A2) + 351 (Schedule P line 20 Other State Tax Credit).
    expect(run.form540("45_schedule_p_credits")).toBe(100 + 200 + 300 + 4_853 + 351);
  });

  it("reports a continuation-statement gap when four Section A2 credits precede code 211", () => {
    const run = evaluate([
      ...base.facts,
      row(makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row(makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row(CA_HOMELESS_HIRING_KEYS.carryover, 300),
      row(CA_LAMBRA_KEYS.business, {
        businessName: "Vellacourt Steel Works",
        businessAddress: "1290 Industrial Way, Calexico, CA 92231",
        lambraName: "Tustin Legacy",
        operatesBusiness: false,
      }),
      row(CA_LAMBRA_KEYS.businessIncome, [
        { line: "pass_through", description: "Legacy Partners", amount: 50_000, percentage: 1 },
      ]),
      row(CA_LAMBRA_KEYS.hiringCreditCarryover, 400),
      row(CA_LAMBRA_KEYS.hiringCreditOriginationYear, 2016),
      row(CA_LAMBRA_KEYS.salesUseTaxCreditCarryover, 0),
      row(CA_LAMBRA_KEYS.nolCarryovers, []),
    ]);
    const line1a = run.field("form-3808", "0.line.1a_hiring_credit_carryover");
    expect(isGap(line1a)).toBe(true);
    expect(reasonOf(line1a)).toContain("lines 6 to 9");
    expect(reasonOf(line1a)).toContain("continuation statement");
  });
});

describe("law audit: 3808-F4 (qualifying 1987 SIC code, decision 3808-3)", () => {
  it("takes no credit with a code outside the qualifying ranges, and carries the whole carryover on", () => {
    const withoutMea = evaluate(base.facts.filter((fact) => !MEA_KEYS.includes(fact.key)));
    for (const sicCode of ["5812", "7371", "0210", "344"]) {
      const run = evaluate(withFacts({ [CA_MEA_KEYS.business]: { ...BUSINESS, sicCode } }));
      expect(run.missing).toEqual([]);
      expect(run.form("0.header.sic_code")).toBe(sicCode);
      expect(typeof run.form("1.line.5_mea_business_income_limitation")).toBe("number");
      expect(run.form("0.line.1a_hiring_credit_carryover")).toBe(0);
      expect(run.form("1.line.6a_hiring_credit_carryover_col_f")).toBe(0);
      expect(run.form("1.line.6b_hiring_credit_carryover_col_e")).toBe(0);
      expect(run.form("1.line.6b_hiring_credit_carryover_col_g")).toBe(
        run.form("1.line.6b_hiring_credit_carryover_col_b"),
      );
      expect(isGap(run.field("form-540", "line.47_total_credits"))).toBe(false);
      // The return's tax is the tax without the MEA credit.
      expect(run.form540("48_tax_after_credits")).toBe(withoutMea.form540("48_tax_after_credits"));
    }
  });

  it("takes the credit with a qualifying code", () => {
    const run = evaluate(withFacts({ [CA_MEA_KEYS.business]: { ...BUSINESS, sicCode: "0723" } }));
    expect(run.form("0.line.1a_hiring_credit_carryover")).toBe(5_453);
  });
});

describe("law audit: 3808-F5 (per-row percentage on trade/business lines)", () => {
  it("honors row.percentage = 1 on a wholly-within-MEA trade row alongside an apportioned business", () => {
    const run = evaluate(
      withFacts({
        [CA_MEA_KEYS.businessIncome]: [
          { line: "schedule_c", description: "Vellacourt Steel Works", amount: 60_000 },
          {
            line: "schedule_e",
            description: "Calexico Shop Rental",
            amount: 40_000,
            percentage: 1,
          },
        ],
      }),
    );
    expect(run.missing).toEqual([]);
    expect(run.form("0.line.2_average_apportionment_percentage")).toBe("0.7500");
    // 60,000 * 0.75 + 40,000 * 1.00 = 85,000 (not 75,000).
    expect(run.form("1.line.1_trade_or_business_income")).toBe(85_000);
  });

  it("does not require Section A for an investor whose trade row specifies its own percentage", () => {
    const investor = {
      ...BUSINESS,
      operatesBusiness: false,
      property: undefined,
      payroll: undefined,
    };
    const run = evaluate(
      withFacts({
        [CA_MEA_KEYS.business]: investor,
        [CA_MEA_KEYS.businessIncome]: [
          {
            line: "pass_through",
            description: "Imperial Forge LLC",
            amount: 40_000,
            percentage: 0.5,
          },
          {
            line: "schedule_d1",
            description: "Calexico Press Sale",
            amount: 15_000,
            percentage: 1,
          },
        ],
      }),
    );
    expect(run.missing).toEqual([]);
    expect(run.form("0.line.2_average_apportionment_percentage")).toBeUndefined();
    expect(run.form("1.line.1_trade_or_business_income")).toBe(35_000);
  });
});
