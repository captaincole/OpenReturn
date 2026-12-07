/*
 * Law audit regression tests for FTB 3541 (3541-F1 through 3541-F5):
 * - 3541-F1: Part IV line 21 guards all eight additional Section B2 credit
 *   forms applied after Program 4.0, without false positives on NOL-only,
 *   Section-A2-only, or recapture-only filings.
 * - 3541-F2: $5,000,000 business credit limitation counts non-film business
 *   credits before Section B2 on Part IV line 25 (without double-counting
 *   Section A2 film credits), and caps the no-Schedule-P path across FTB 3541
 *   and FTB 3805Z.
 * - 3541-F3: Part II line 12c and line 13 account for FTB 3870 film-credit
 *   elections and propagate line 12a gaps onto line 12c.
 * - 3541-F4: Purchased-credit discount guard covers prior-year purchased
 *   credit carryovers (both full and partial).
 * - 3541-F5: Header name uses California filing status (namesOnCaliforniaReturn),
 *   and program/election header checkboxes are gapped on RDP filings.
 */

import { describe, expect, it } from "vitest";
import {
  CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
  CA_ENTERPRISE_ZONE_KEYS,
  CA_FILING_STATUS_KEY,
  CA_PRISON_INMATE_LABOR_KEYS,
  CA_RESEARCH_CREDIT_KEYS,
  SPOUSE_KEYS,
  isCaFilmCreditFactKey,
  makeCaFilmCreditFactKey,
  makeCaRefundableCreditElectionFactKey,
  type CaFilmCreditFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { certificateFigures } from "../../../../../src/state/ca/3541/certificate.js";
import type {
  FilmCertificate,
  Form3541FilingInfo,
} from "../../../../../src/state/ca/3541/filingInfo.js";
import { line13 } from "../../../../../src/state/ca/3541/lines.js";
import { partIVOf } from "../../../../../src/state/ca/3541/partIV.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { lyrelleScenario } from "../../../../scenarios/synthetic/lyrelle/index.js";
import { moriaScenario as base } from "../../../../scenarios/synthetic/moria/index.js";
import type { Scenario } from "../../../../types.js";

const isGap = (result: unknown) =>
  typeof result === "object" &&
  result !== null &&
  (result as { unsupported?: boolean }).unsupported === true;

const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

const makeRow = (
  scenario: Scenario,
  category: string,
  key: string,
  value: unknown,
): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-07T00:00:00Z",
});

const withoutFilm = (facts: TaxFactRow[]) =>
  facts.filter((fact) => !isCaFilmCreditFactKey(fact.key));
const withoutOtherState = (facts: TaxFactRow[]) =>
  facts.filter((fact) => !fact.key.startsWith("other_state_tax."));

const withFilm = (scenario: Scenario, ...values: Array<Partial<CaFilmCreditFactValue>>) => [
  ...withoutFilm(scenario.facts),
  ...values.map((value, index) =>
    makeRow(scenario, "other", makeCaFilmCreditFactKey(`cert-${index}`), value),
  ),
];

const withDecision = (scenario: Scenario, key: string, value: unknown): AIDecisionRow[] => [
  ...scenario.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3541-law-audit", taxYear: base.taxYear },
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
  return { result, files, field, value };
}

const PROGRAM_40_CERT: FilmCertificate = {
  factKey: makeCaFilmCreditFactKey("p40"),
  certificateNumber: 8300,
  yearIssued: 2025,
  copyrightRegistrationNumber: "PA0000000001",
  source: "generated",
  credit: 200_000,
  carryover: 0,
  appliedToSalesAndUseTax: 0,
  soldToOthers: 0,
  throughDisregardedEntity: false,
  refundableElection: true,
};

const PROGRAM_40_FACT: CaFilmCreditFactValue = {
  certificateNumber: 8300,
  yearIssued: 2025,
  copyrightRegistrationNumber: "PA0000000001",
  source: "generated",
  credit: 200_000,
  carryoverFromPriorYear: 0,
  refundableElection: true,
};

const PROGRAM_30_FACT: CaFilmCreditFactValue = {
  certificateNumber: 7488,
  yearIssued: 2024,
  copyrightRegistrationNumber: "PA0000000002",
  source: "pass_through",
  credit: 3_000_000,
  carryoverFromPriorYear: 0,
  owner: { name: "Test Features LP", idType: "fein", idNumber: "000000001" },
};

const mustFileMap = (formIds: string[]) =>
  Object.fromEntries(formIds.map((formId) => [formId, { decisionKey: "", value: true }]));

const basePartIVInfo = (
  extraForms: string[] = [],
  extraInfo: Record<string, unknown> = {},
): Form3541FilingInfo =>
  ({
    mustFile: mustFileMap(["form-540", "form-3541", ...extraForms]),
    filmCertificates: [PROGRAM_40_CERT],
    ...extraInfo,
  }) as unknown as Form3541FilingInfo;

const basePartIVReader = (values: Record<string, unknown> = {}) => {
  const fields: Record<string, unknown> = {
    "form-540.line.35_total_tax_after_credits": 100_000,
    ...values,
  };
  return (fieldId: string) => fields[fieldId];
};

describe("3541-F1: Part IV guards all Section B2 credits applied after Program 4.0", () => {
  it("guards form-3592, form-3503, form-3523, and form-3521 when filing", () => {
    for (const formId of ["form-3592", "form-3503", "form-3523", "form-3521"]) {
      const result = partIVOf(basePartIVReader(), basePartIVInfo([formId]), 0);
      expect(isGap(result), `expected gap for ${formId}`).toBe(true);
    }
  });

  it("guards form-3809 with credit carryovers, but not NOL-only form-3809", () => {
    const withHiring = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3809"], { tta: { hiringCarryover: 10_000, salesCarryover: 0 } }),
      0,
    );
    expect(isGap(withHiring)).toBe(true);

    const nolOnly = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3809"], {
        tta: {
          hiringCarryover: 0,
          salesCarryover: 0,
          nolRows: [{ lossYear: 2012, carryover: 5000 }],
        },
      }),
      0,
    );
    expect(isGap(nolOnly)).toBe(false);
    expect(nolOnly).toMatchObject({ line21: 100_000, line22: 100_000, line25: 18_000 });
  });

  it("guards form-3531 with credits, but not recapture-only form-3531", () => {
    const withAgreement = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3531"], {
        competes: {
          agreements: [{ factKey: "a", creditEarned: 40_000, throughDisregardedSmllc: false }],
          passThroughRows: [],
          carryovers: [],
          recaptureWaits: false,
        },
      }),
      0,
    );
    expect(isGap(withAgreement)).toBe(true);

    const recaptureOnly = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3531"], {
        competes: {
          agreements: [],
          passThroughRows: [],
          carryovers: [],
          recapture: { recaptured: 5000, previouslyUsed: 5000 },
          recaptureWaits: false,
        },
      }),
      0,
    );
    expect(isGap(recaptureOnly)).toBe(false);
    expect(recaptureOnly).toMatchObject({ line21: 100_000, line25: 18_000 });
  });

  it("guards form-3835 with credits, but not recapture-only form-3835", () => {
    const withCredit = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3835"], {
        historicRehab: {
          allocation: { currentYearCredit: 15_000 },
          carryover: 0,
          recaptureWaits: false,
        },
      }),
      0,
    );
    expect(isGap(withCredit)).toBe(true);

    const recaptureOnly = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3835"], {
        historicRehab: {
          allocation: { currentYearCredit: 0 },
          carryover: 0,
          recapture: { event: "residence_not_principal", creditAllowed: 10_000 },
          recaptureWaits: false,
        },
      }),
      0,
    );
    expect(isGap(recaptureOnly)).toBe(false);
    expect(recaptureOnly).toMatchObject({ line21: 100_000, line25: 18_000 });
  });

  it("guards form-3540 with Section B2 repealed credits, but not Section-A2-only or recapture-only form-3540", () => {
    const sectionB2 = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3540"], {
        repealedCredits: [{ factKey: "c1", code: "196", carryover: 5_000 }],
      }),
      0,
    );
    expect(isGap(sectionB2)).toBe(true);

    const sectionA2Only = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3540"], {
        repealedCredits: [{ factKey: "c2", code: "240", carryover: 5_000 }],
      }),
      0,
    );
    expect(isGap(sectionA2Only)).toBe(false);

    const recaptureOnly = partIVOf(
      basePartIVReader(),
      basePartIVInfo(["form-3540"], {
        repealedCredits: [],
        farmworkerHousingRecapture: { totalCreditClaimed: 5_000, monthsOperated: 12 },
      }),
      0,
    );
    expect(isGap(recaptureOnly)).toBe(false);
  });

  it("on a whole return: non-passive FTB 3523 research credit makes Part IV and Form 540 line 74 gaps", () => {
    const facts = [
      ...withoutOtherState(withFilm(base, PROGRAM_40_FACT)),
      makeRow(base, "other", CA_RESEARCH_CREDIT_KEYS.carryover, 40_000),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3523")).toBe(true);
    expect(run.files("form-3801-cr")).toBe(false);
    expect(isGap(run.field("form-3541", "1.line.21_ca_income_tax_liability"))).toBe(true);
    expect(isGap(run.field("form-540", "line.74_motion_picture_production_credit"))).toBe(true);
  });
});

describe("3541-F2: $5,000,000 business credit limit counts non-film credits on Part IV and caps no-Schedule-P path", () => {
  it("Part IV counts Schedule P line 4 and Section A2 business credits against the $5,000,000 limit", () => {
    const bigProgram40: FilmCertificate = { ...PROGRAM_40_CERT, credit: 2_000_000 };
    const info = {
      mustFile: mustFileMap(["form-540", "form-3541", "form-3507", "schedule-p"]),
      filmCertificates: [bigProgram40],
    } as unknown as Form3541FilingInfo;
    /*
     * Schedule P: line 4 used $4,800,000 (FTB 3507); line 16 Program 4.0 used $200,000, balance $0.
     * Line 22 = $1,800,000, line 23 = $1,620,000, line 24 = $324,000 -> total $5,324,000 > $5,000,000.
     */
    const read = basePartIVReader({
      "form-540.line.35_total_tax_after_credits": 5_000_000,
      "schedule-p.1.part3.4_prison_inmate_labor_credit_col_b": 4_800_000,
      "schedule-p.3.part3.16_credit_used_col_b": 200_000,
      "schedule-p.3.part3.16_tax_balance_col_c": 0,
    });
    const result = partIVOf(read, info, 0);
    expect(isGap(result)).toBe(true);
    expect(reasonOf(result)).toContain("5,000,000");

    // Non-film Section A2 credit on line 6 ($4,500,000) + line 16 ($200,000) + line 24 ($324,000) > $5M.
    const a2Read = basePartIVReader({
      "form-540.line.35_total_tax_after_credits": 4_700_000,
      "schedule-p.2.part3.6_credit_used_col_b": 4_500_000,
      "schedule-p.3.part3.16_credit_used_col_b": 200_000,
      "schedule-p.3.part3.16_tax_balance_col_c": 0,
    });
    expect(isGap(partIVOf(a2Read, info, 0))).toBe(true);
  });

  it("Part IV does not double-count Section A2 film credits already included in Schedule P lines 6-9", () => {
    const newFilmA2: FilmCertificate = {
      ...PROGRAM_40_CERT,
      factKey: makeCaFilmCreditFactKey("a2"),
      certificateNumber: 5408,
      yearIssued: 2024,
      credit: 1_500_000,
      refundableElection: false,
    };
    const program40: FilmCertificate = {
      ...PROGRAM_40_CERT,
      credit: 3_000_000,
    };
    const info = {
      mustFile: mustFileMap(["form-540", "form-3541", "form-3507", "schedule-p"]),
      filmCertificates: [newFilmA2, program40],
    } as unknown as Form3541FilingInfo;
    /*
     * Line 4 ($2,000,000) + line 6 A2 film ($1,500,000) + line 16 Program 4.0 ($500,000) = $4,000,000.
     * Line 22 = $2,500,000, line 23 = $2,250,000, line 24 = $450,000 -> total $4,450,000 <= $5,000,000.
     * Double-counting A2 film ($1,500,000) would wrongly compute $5,950,000 > $5,000,000!
     */
    const read = basePartIVReader({
      "form-540.line.35_total_tax_after_credits": 4_000_000,
      "schedule-p.1.part3.4_prison_inmate_labor_credit_col_b": 2_000_000,
      "schedule-p.2.part3.6_credit_used_col_b": 1_500_000,
      "schedule-p.3.part3.16_credit_used_col_b": 500_000,
      "schedule-p.3.part3.16_tax_balance_col_c": 0,
    });
    const result = partIVOf(read, info, 1);
    expect(isGap(result)).toBe(false);
    expect(result).toMatchObject({ line24: 450_000, line25: 450_000, line26: 0 });
  });

  it("without Schedule P, aggregate FTB 3541 + FTB 3805Z credits cannot exceed $5,000,000", () => {
    const studioW2 = lyrelleScenario.facts.find((fact) => fact.category === "wages")!;
    const facts: TaxFactRow[] = [
      ...withoutFilm(lyrelleScenario.facts).filter((fact) => fact !== studioW2),
      {
        ...studioW2,
        value: { ...(studioW2.value as object), box1: 70_000_000, box16: 70_000_000 },
      },
      makeRow(lyrelleScenario, "other", makeCaFilmCreditFactKey("p30"), PROGRAM_30_FACT),
      makeRow(lyrelleScenario, "other", CA_ENTERPRISE_ZONE_KEYS.business, {
        role: "investor",
        businessName: "Delta Valley Partners LP",
        businessAddress: "100 Main St, Fresno, CA 93721",
        zoneName: "Fresno",
        incomeItems: [
          {
            line: "pass_through",
            description: "Delta Valley Partners LP",
            amount: 50_000_000,
            zoneShare: 1,
          },
        ],
      }),
      makeRow(lyrelleScenario, "other", CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover, 3_000_000),
      makeRow(lyrelleScenario, "other", CA_ENTERPRISE_ZONE_KEYS.hiringCreditOriginationYear, 2016),
      makeRow(lyrelleScenario, "other", CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover, 0),
      makeRow(lyrelleScenario, "other", CA_ENTERPRISE_ZONE_KEYS.nolCarryovers, []),
    ];
    const run = evaluate(facts, lyrelleScenario.decisions);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.files("form-3541")).toBe(true);
    expect(run.files("form-3805z")).toBe(true);
    expect(run.value("form-3541", "1.line.12a_credit_claimed")).toBe(3_000_000);
    /*
     * 3805z-F1 guards Form 540 line 35 > $5,000,000 with OVER_BUSINESS_CREDIT_LIMIT rather than
     * allowing an uncapped $6,000,000 combined credit on Form 540 line 47.
     */
    expect(isGap(run.field("form-3805z", "0.line.1c_total_credit_carryover"))).toBe(true);
    expect(reasonOf(run.field("form-3805z", "0.line.1c_total_credit_carryover"))).toContain(
      "5,000,000",
    );
    expect(run.value("form-540", "line.47_total_credits")).toBeUndefined();
  });
});

describe("3541-F3: Part II line 12c and line 13 handle FTB 3870 film-credit elections", () => {
  it("line13 subtracts line 12c alongside lines 12a, 12b, and 12d", () => {
    expect(line13(2_000_000, 1_000_000, 1_000_000, undefined)).toBe(0);
    expect(line13(2_000_000, 500_000, 600_000, 400_000)).toBe(500_000);
  });

  it("computes line 12c and reduces line 13 when Schedule P caps a film credit and FTB 3870 elects it", () => {
    const studioW2 = lyrelleScenario.facts.find((fact) => fact.category === "wages")!;
    const facts: TaxFactRow[] = [
      ...withoutFilm(lyrelleScenario.facts).filter((fact) => fact !== studioW2),
      {
        ...studioW2,
        value: { ...(studioW2.value as object), box1: 150_000_000, box16: 150_000_000 },
      },
      makeRow(lyrelleScenario, "state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.carryover, 4_000_000),
      makeRow(lyrelleScenario, "state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages, {
        wages: 0,
      }),
      makeRow(lyrelleScenario, "other", makeCaFilmCreditFactKey("p30"), {
        ...PROGRAM_30_FACT,
        credit: 2_000_000,
      }),
      makeRow(lyrelleScenario, "other", CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY, true),
      makeRow(
        lyrelleScenario,
        "state_local_tax",
        makeCaRefundableCreditElectionFactKey("film-239"),
        { creditCode: "239", amount: 1_000_000 },
      ),
    ];
    const run = evaluate(facts, lyrelleScenario.decisions);
    expect(run.files("form-3870")).toBe(true);
    expect(run.value("form-3541", "1.line.12a_credit_claimed")).toBe(1_000_000);
    expect(run.value("form-3541", "1.line.12c_credit_elected_refundable_future")).toBe(1_000_000);
    expect(run.value("form-3541", "1.line.13_credit_carryover_future_years")).toBe(0);
    expect(run.value("form-3870", "0.line.1a_credit_code_col_b")).toBe("239");
    expect(run.value("form-3870", "0.line.1a_refundable_credit_amount_col_c")).toBe(1_000_000);
  });

  it("gaps lines 12c and 13 when FTB 3870 over-elects past the $5,000,000-disallowed amount", () => {
    const studioW2 = lyrelleScenario.facts.find((fact) => fact.category === "wages")!;
    const facts: TaxFactRow[] = [
      ...withoutFilm(lyrelleScenario.facts).filter((fact) => fact !== studioW2),
      {
        ...studioW2,
        value: { ...(studioW2.value as object), box1: 150_000_000, box16: 150_000_000 },
      },
      makeRow(lyrelleScenario, "state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.carryover, 4_000_000),
      makeRow(lyrelleScenario, "state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages, {
        wages: 0,
      }),
      makeRow(lyrelleScenario, "other", makeCaFilmCreditFactKey("p30"), {
        ...PROGRAM_30_FACT,
        credit: 2_000_000,
      }),
      makeRow(lyrelleScenario, "other", CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY, true),
      makeRow(
        lyrelleScenario,
        "state_local_tax",
        makeCaRefundableCreditElectionFactKey("film-239"),
        { creditCode: "239", amount: 1_500_000 },
      ),
    ];
    const run = evaluate(facts, lyrelleScenario.decisions);
    expect(isGap(run.field("form-3541", "1.line.12c_credit_elected_refundable_future"))).toBe(true);
    expect(isGap(run.field("form-3541", "1.line.13_credit_carryover_future_years"))).toBe(true);
  });

  it("gaps lines 12c and 13 when multiple certificates share a code elected on FTB 3870", () => {
    const studioW2 = lyrelleScenario.facts.find((fact) => fact.category === "wages")!;
    const facts: TaxFactRow[] = [
      ...withoutFilm(lyrelleScenario.facts).filter((fact) => fact !== studioW2),
      {
        ...studioW2,
        value: { ...(studioW2.value as object), box1: 150_000_000, box16: 150_000_000 },
      },
      makeRow(lyrelleScenario, "state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.carryover, 4_000_000),
      makeRow(lyrelleScenario, "state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages, {
        wages: 0,
      }),
      makeRow(lyrelleScenario, "other", makeCaFilmCreditFactKey("p30-a"), {
        ...PROGRAM_30_FACT,
        certificateNumber: 7488,
        credit: 1_000_000,
      }),
      makeRow(lyrelleScenario, "other", makeCaFilmCreditFactKey("p30-b"), {
        ...PROGRAM_30_FACT,
        certificateNumber: 7489,
        credit: 1_000_000,
      }),
      makeRow(lyrelleScenario, "other", CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY, true),
      makeRow(
        lyrelleScenario,
        "state_local_tax",
        makeCaRefundableCreditElectionFactKey("film-239"),
        { creditCode: "239", amount: 1_000_000 },
      ),
    ];
    const run = evaluate(facts, lyrelleScenario.decisions);
    expect(isGap(run.field("form-3541", "1.line.12c_credit_elected_refundable_future"))).toBe(true);
    expect(isGap(run.field("form-3541", "1.line.13_credit_carryover_future_years"))).toBe(true);
  });

  it("propagates line 12a gaps onto line 12c", () => {
    const run = evaluate(withFilm(base, { ...PROGRAM_30_FACT, credit: 5_000_001 }));
    expect(isGap(run.field("form-3541", "1.line.12a_credit_claimed"))).toBe(true);
    expect(isGap(run.field("form-3541", "1.line.12c_credit_elected_refundable_future"))).toBe(true);
  });
});

describe("3541-F4: Purchased-credit discount guard covers prior-year purchased carryovers", () => {
  const purchasedCarryover: FilmCertificate = {
    factKey: makeCaFilmCreditFactKey("bought-carryover"),
    certificateNumber: 7488,
    yearIssued: 2024,
    copyrightRegistrationNumber: "PA0000000003",
    source: "purchased",
    credit: 0,
    carryover: 100_000,
    appliedToSalesAndUseTax: 0,
    soldToOthers: 0,
    purchasePrice: 85_000,
    owner: { name: "Indie Film LLC", idType: "fein", idNumber: "000000003" },
    throughDisregardedEntity: false,
    refundableElection: false,
  };

  it("triggers BOUGHT_BELOW_CREDIT when purchasePrice < credit + carryover", () => {
    const result = certificateFigures(purchasedCarryover);
    expect(isGap(result)).toBe(true);
    expect(reasonOf(result)).toContain("bought for less");
  });

  it("guards a partial prior-year purchased carryover even when purchasePrice >= remaining carryover", () => {
    const partial = { ...purchasedCarryover, carryover: 50_000, purchasePrice: 85_000 };
    const result = certificateFigures(partial);
    expect(isGap(result)).toBe(true);
  });

  it("on a whole return: discounted prior-year purchased carryover gaps line 11 and line 12a", () => {
    const run = evaluate(
      withFilm(base, {
        ...PROGRAM_30_FACT,
        source: "purchased",
        credit: 0,
        carryoverFromPriorYear: 100_000,
        purchasePrice: 85_000,
      }),
    );
    expect(run.value("form-3541", "0.line.5a_credit_carryover_prior_year")).toBe(100_000);
    expect(isGap(run.field("form-3541", "0.line.11_total_available_credit"))).toBe(true);
    expect(isGap(run.field("form-3541", "1.line.12a_credit_claimed"))).toBe(true);
  });
});

describe("3541-F5: California filing status names and RDP gaps on header boxes", () => {
  it("uses California filing status for name_on_return and gaps program and election boxes on RDP filings", () => {
    const spouseFacts = [
      makeRow(base, "identity", SPOUSE_KEYS.firstName, "Jordan"),
      makeRow(base, "identity", SPOUSE_KEYS.lastName, "Vane"),
    ];
    // Federal single, California married/RDP filing jointly -> both names; header boxes gapped.
    const rdpJoint = evaluate([
      ...withoutOtherState(withFilm(base, PROGRAM_40_FACT)),
      ...spouseFacts,
      makeRow(base, "other", CA_FILING_STATUS_KEY, "married_filing_jointly"),
    ]);
    expect(rdpJoint.value("form-3541", "0.header.name_on_return")).toBe(
      "Moria Veltane & Jordan Vane",
    );
    expect(isGap(rdpJoint.field("form-3541", "0.header.program_4_0_credit"))).toBe(true);
    expect(isGap(rdpJoint.field("form-3541", "0.header.refundable_program_4_0_election"))).toBe(
      true,
    );
    expect(isGap(rdpJoint.field("form-3541", "1.line.12a_credit_claimed"))).toBe(true);

    // Federal married filing jointly, California married filing separately -> primary taxpayer only.
    const caSeparate = evaluate(
      [
        ...withoutOtherState(withFilm(base, PROGRAM_40_FACT)),
        ...spouseFacts,
        makeRow(base, "other", CA_FILING_STATUS_KEY, "married_filing_separately"),
      ],
      withDecision(base, "decisions.scope.filing_status", "married_filing_jointly"),
    );
    expect(caSeparate.value("form-3541", "0.header.name_on_return")).toBe("Moria Veltane");
  });
});
