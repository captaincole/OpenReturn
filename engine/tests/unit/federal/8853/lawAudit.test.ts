/*
 * Law-audit findings for Form 8853 (docs/law-audit/forms/8853.md,
 * docs/law-audit/fixes/8853.md): all 10 confirmed Class 1 findings with their
 * dollar examples and edge cases.
 */

import { describe, expect, it } from "vitest";
import {
  ARCHER_MSA_KEYS,
  LTC_KEYS,
  makeHsaDistributionFactKey,
  makeLtcBenefitsFactKey,
  makeTaxFavoredAccountsFactKey,
  makeW2FactKey,
  type ArcherMsaCoveragePeriod,
  type HsaDistributionFactValue,
  type LtcBenefitsFactValue,
  type TaxFavoredAccountsFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form8853PartALines } from "../../../../src/federal/5329/healthAccounts.js";
import { line3Limitation, monthlyLimitation, partI } from "../../../../src/federal/8853/lines.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { thaddeusScenario as base } from "../../../scenarios/synthetic/thaddeus/index.js";

const FORM = "form-8853";
const isFormInput = (fact: TaxFactRow) =>
  fact.category === "hsa" || fact.category === "medical" || fact.category === "wages";
const otherFacts = base.facts.filter((fact) => !isFormInput(fact));
const template = base.facts.find((fact) => fact.category === "hsa")!;
const wagesNoCodeR = base.facts.find((fact) => fact.category === "wages")!;

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});
const answer = (key: string, value: unknown) =>
  row(key.startsWith("medical.") ? "medical" : "hsa", key, value);
const accounts = (value: TaxFavoredAccountsFactValue) =>
  row("retirement", makeTaxFavoredAccountsFactKey("taxpayer"), value);
const sa = (id: string, value: Partial<HsaDistributionFactValue>) =>
  row("hsa", makeHsaDistributionFactKey("trust", id), {
    payerName: "Trust",
    box1: 1000,
    box3: "1",
    box5: "Archer MSA",
    ...value,
  });
const ltc = (id: string, value: Partial<LtcBenefitsFactValue>) =>
  row("medical", makeLtcBenefitsFactKey("insurer", id), {
    payerName: "Insurer",
    insuredName: "Ilse Varnholt",
    insuredSsn: "400-00-8855",
    box1: 10000,
    box3: "per_diem",
    box4: true,
    box5: "chronically_ill",
    ...value,
  });
const w2 = (box12: W2FactValue["box12"]) =>
  row("wages", makeW2FactKey("puget-cedar"), {
    ...(wagesNoCodeR.value as W2FactValue),
    box12,
  });
const spouseW2 = (box12: W2FactValue["box12"]) =>
  row("wages", makeW2FactKey("spouse-clinic"), {
    ...(wagesNoCodeR.value as W2FactValue),
    owner: "spouse",
    box12,
  });
const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });
const SINGLE = decision("decisions.scope.filing_status", "single");
const MFS = decision("decisions.scope.filing_status", "married_filing_separately");

function evaluate(
  facts: TaxFactRow[],
  extraDecisions: AIDecisionRow[] = [],
  baseOverride?: TaxFactRow[],
) {
  const from = baseOverride ?? otherFacts;
  const result = evaluateScenario({
    filing: { id: "form-8853-law-audit", taxYear: base.taxYear },
    facts: [...from, ...facts],
    decisions: [
      ...base.decisions.filter(
        (kept) => !extraDecisions.some((extra) => extra.decisionKey === kept.decisionKey),
      ),
      ...extraDecisions,
    ],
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
  const reason = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok ? found.reason : undefined;
  };
  const missing = (formId = FORM) => result.filingInfo?.missingInputs?.[formId] ?? [];
  return { files, field, value, reason, missing, info: result.filingInfo };
}

describe("8853-F1: HDHP maximum annual out-of-pocket expense limits", () => {
  it("returns 0 when out-of-pocket max exceeds $5,700 (self-only) or $10,500 (family) or is < 0", () => {
    const selfOk: ArcherMsaCoveragePeriod = {
      months: 12,
      coverage: "self-only",
      annualDeductible: 3500,
      annualOutOfPocketMax: 5700,
    };
    const selfOver: ArcherMsaCoveragePeriod = {
      months: 12,
      coverage: "self-only",
      annualDeductible: 3500,
      annualOutOfPocketMax: 5701,
    };
    const selfNeg: ArcherMsaCoveragePeriod = {
      months: 12,
      coverage: "self-only",
      annualDeductible: 3500,
      annualOutOfPocketMax: -1,
    };
    const famOk: ArcherMsaCoveragePeriod = {
      months: 12,
      coverage: "family",
      annualDeductible: 6000,
      annualOutOfPocketMax: 10500,
    };
    const famOver: ArcherMsaCoveragePeriod = {
      months: 12,
      coverage: "family",
      annualDeductible: 6000,
      annualOutOfPocketMax: 10501,
    };
    expect(monthlyLimitation(selfOk)).toBeCloseTo(2275);
    expect(monthlyLimitation(selfOver)).toBe(0);
    expect(monthlyLimitation(selfNeg)).toBe(0);
    expect(monthlyLimitation(famOk)).toBeCloseTo(4500);
    expect(monthlyLimitation(famOver)).toBe(0);
  });

  it("audit example: $3,500 self-only deductible with $6,500 OOP max gives line 3 = 0, line 5 = 0, and $137 Form 5329 tax", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        answer(ARCHER_MSA_KEYS.coverage, [
          {
            months: 12,
            coverage: "self-only",
            annualDeductible: 3500,
            annualOutOfPocketMax: 6500,
          },
        ]),
        answer(ARCHER_MSA_KEYS.ownContributions, 2275),
        answer(ARCHER_MSA_KEYS.compensation, 60000),
        accounts({ archerMsaYearEndValue: 5000 }),
      ],
      [SINGLE],
    );
    expect(run.value(FORM, "0.line.3_limitation")).toBe(0);
    expect(run.value(FORM, "0.line.5_archer_msa_deduction")).toBe(0);
    expect(run.files("form-5329")).toBe(true);
    expect(run.value("form-5329", "1.line.39_archer_msa_excess_contributions_2025")).toBe(2275);
    expect(run.value("form-5329", "1.line.41_archer_msa_additional_tax")).toBe(137);
    expect(run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(137);
  });
});

describe("8853-F2: MFJ with employer contribution requires coverage and holds Part I waiting", () => {
  it("requires coverage and holds line 5 waiting on MFJ when own > 0 and coverage is absent", () => {
    const run = evaluate([
      wagesNoCodeR,
      spouseW2([{ code: "R", amount: 1000 }]),
      answer(ARCHER_MSA_KEYS.ownContributions, 2000),
    ]);
    expect(run.missing()).toContain(ARCHER_MSA_KEYS.coverage);
    expect(run.missing()).toContain(ARCHER_MSA_KEYS.compensation);
    expect(run.value(FORM, "0.line.5_archer_msa_deduction")).toBeUndefined();
    expect(run.value("schedule-1", "1.line.23")).toBeUndefined();
  });

  it("emits BOTH_SPOUSES once the other spouse's self-only coverage is supplied", () => {
    const run = evaluate([
      wagesNoCodeR,
      spouseW2([{ code: "R", amount: 1000 }]),
      answer(ARCHER_MSA_KEYS.ownContributions, 2000),
      answer(ARCHER_MSA_KEYS.coverage, [
        { months: 12, coverage: "self-only", annualDeductible: 3500, owner: "taxpayer" },
      ]),
      answer(ARCHER_MSA_KEYS.compensation, 60000),
    ]);
    expect(run.field(FORM, "0.line.5_archer_msa_deduction")).toMatchObject({ unsupported: true });
    expect(run.reason(FORM, "0.line.5_archer_msa_deduction")).toContain("Both spouses");
  });
});

describe("8853-F3: line 5 and Form 5329 Part VI limit are floored at 0", () => {
  it("partI floors line 5 at 0 when line 4 compensation is negative", () => {
    expect(partI({ ownContributions: 2000, limitation: 2500, compensation: -5000 }).line5).toBe(0);
  });

  it("form8853PartALines floors limit at 0 when line 4 is negative", () => {
    const lines = form8853PartALines({
      form8853Lines: {
        "0.line.2_archer_msa_contributions": 2000,
        "0.line.3_limitation": 2500,
        "0.line.4_compensation": -5000,
        "0.line.5_archer_msa_deduction": 0,
      },
      form8853Expected: ["0.line.2_archer_msa_contributions", "0.line.5_archer_msa_deduction"],
    });
    expect(lines).toMatchObject({ limit: 0, line5: 0 });
  });

  it("audit example: -$5,000 Schedule C net loss yields $0 on Form 8853 line 5 and Schedule 1 line 23", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        answer(ARCHER_MSA_KEYS.coverage, [
          { months: 12, coverage: "self-only", annualDeductible: 3846 },
        ]),
        answer(ARCHER_MSA_KEYS.ownContributions, 2000),
        answer(ARCHER_MSA_KEYS.compensation, -5000),
        accounts({ archerMsaYearEndValue: 3000 }),
      ],
      [SINGLE, decision("decisions.scope.must_file_schedule_1", true)],
    );
    expect(run.value(FORM, "0.line.4_compensation")).toBe(-5000);
    expect(run.value(FORM, "0.line.5_archer_msa_deduction")).toBe(0);
    expect(run.value("schedule-1", "1.line.23")).toBe(0);
    expect(run.value("form-5329", "1.line.39_archer_msa_excess_contributions_2025")).toBe(2000);
    expect(run.value("form-5329", "1.line.41_archer_msa_additional_tax")).toBe(120);
  });
});

describe("8853-F5: excess employer Archer MSA contributions", () => {
  const excessFacts = (extra: TaxFactRow[] = []) => [
    w2([{ code: "R", amount: 3275 }]),
    answer(ARCHER_MSA_KEYS.ownContributions, 0),
    answer(ARCHER_MSA_KEYS.coverage, [
      { months: 12, coverage: "self-only", annualDeductible: 3500 },
    ]),
    answer(ARCHER_MSA_KEYS.compensation, 60000),
    accounts({ archerMsaYearEndValue: 5000 }),
    ...extra,
  ];

  it("keeps printed Form 8853 lines 3–4 blank, asks excessEmployerInWages, and waits on Schedule 1 line 8z", () => {
    const run = evaluate(excessFacts(), [SINGLE]);
    expect(run.value(FORM, "0.line.1_employer_contributions")).toBe(3275);
    expect(run.value(FORM, "0.line.3_limitation")).toBeUndefined();
    expect(run.value(FORM, "0.line.4_compensation")).toBeUndefined();
    expect(run.value(FORM, "0.line.5_archer_msa_deduction")).toBe(0);
    expect(run.missing()).toContain(ARCHER_MSA_KEYS.excessEmployerInWages);
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value("schedule-1", "0.line.8z")).toBeUndefined();
  });

  it("audit example: not in W-2 wages adds $1,000 to Schedule 1 line 8z and $60 to Form 5329 line 41", () => {
    const run = evaluate(excessFacts([answer(ARCHER_MSA_KEYS.excessEmployerInWages, false)]), [
      SINGLE,
    ]);
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value("schedule-1", "0.line.8z")).toBe(1000);
    expect(String(run.value("schedule-1", "0.line.8z_type"))).toContain("Archer MSA");
    expect(run.files("form-5329")).toBe(true);
    expect(run.value("form-5329", "1.line.39_archer_msa_excess_contributions_2025")).toBe(1000);
    expect(run.value("form-5329", "1.line.41_archer_msa_additional_tax")).toBe(60);
    expect(run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(60);
  });

  it("already in W-2 wages omits line 8z addition while still assessing $60 Form 5329 excise tax", () => {
    const run = evaluate(excessFacts([answer(ARCHER_MSA_KEYS.excessEmployerInWages, true)]), [
      SINGLE,
    ]);
    expect(run.value("schedule-1", "0.line.8z")).toBeUndefined();
    expect(run.value("form-5329", "1.line.39_archer_msa_excess_contributions_2025")).toBe(1000);
    expect(run.value("form-5329", "1.line.41_archer_msa_additional_tax")).toBe(60);
  });

  it("within limit: does not ask excessEmployerInWages and does not file Form 5329 or Schedule 1", () => {
    const run = evaluate(
      [
        w2([{ code: "R", amount: 1800 }]),
        answer(ARCHER_MSA_KEYS.ownContributions, 0),
        answer(ARCHER_MSA_KEYS.coverage, [
          { months: 12, coverage: "self-only", annualDeductible: 3500 },
        ]),
        answer(ARCHER_MSA_KEYS.compensation, 60000),
      ],
      [SINGLE],
    );
    expect(run.missing()).not.toContain(ARCHER_MSA_KEYS.excessEmployerInWages);
    expect(run.files("form-5329")).toBe(false);
    expect(run.files("schedule-1")).toBe(false);
  });

  it("decision 8853-1 (8853-F9): caps excludable employer contribution at smaller of line 3 and line 4 compensation", () => {
    const run = evaluate(
      [
        w2([{ code: "R", amount: 1800 }]),
        answer(ARCHER_MSA_KEYS.ownContributions, 0),
        answer(ARCHER_MSA_KEYS.coverage, [
          { months: 12, coverage: "self-only", annualDeductible: 3500 },
        ]),
        answer(ARCHER_MSA_KEYS.compensation, 1500),
        answer(ARCHER_MSA_KEYS.excessEmployerInWages, false),
        accounts({ archerMsaYearEndValue: 3000 }),
      ],
      [SINGLE],
    );
    expect(run.value("schedule-1", "0.line.8z")).toBe(300);
    expect(run.value("form-5329", "1.line.39_archer_msa_excess_contributions_2025")).toBe(300);
    expect(run.value("form-5329", "1.line.41_archer_msa_additional_tax")).toBe(18);
  });
});

describe("8853-F6: Form 1099-SA box 2 earnings on timely withdrawn excess Archer MSA contributions", () => {
  it("audit example: $50 box 2 earnings reaches Schedule 1 line 8z and triggers Schedule 1", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        sa("excess", { box1: 1050, box2: 50, box3: "2", box5: "Archer MSA" }),
        answer(ARCHER_MSA_KEYS.rolledOverOrExcessWithdrawn, 1050),
      ],
      [SINGLE],
    );
    expect(run.value(FORM, "0.line.6a_total_archer_msa_distributions")).toBe(1050);
    expect(run.value(FORM, "0.line.6b_rollovers_excess_withdrawn")).toBe(1050);
    expect(run.value(FORM, "0.line.8_taxable_archer_msa_distributions")).toBe(0);
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value("schedule-1", "0.line.8z")).toBe(50);
    expect(String(run.value("schedule-1", "0.line.8z_type"))).toContain("Archer MSA");
  });
});

describe("8853-F7: zero-dollar Archer MSA contribution inputs do not trigger Form 8853 or Schedule 1", () => {
  it("own_contributions = 0 does not file Form 8853, request Part I inputs, or trigger Schedule 1", () => {
    const run = evaluate([wagesNoCodeR, answer(ARCHER_MSA_KEYS.ownContributions, 0)], [SINGLE]);
    expect(run.files(FORM)).toBe(false);
    expect(run.files("schedule-1")).toBe(false);
    expect(run.missing()).toEqual([]);
  });

  it("W-2 box 12 code R = 0 or negative does not file Form 8853", () => {
    const zero = evaluate([w2([{ code: "R", amount: 0 }])], [SINGLE]);
    expect(zero.files(FORM)).toBe(false);
    expect(zero.files("schedule-1")).toBe(false);
    expect(zero.missing()).toEqual([]);
    const neg = evaluate([w2([{ code: "R", amount: -100 }])], [SINGLE]);
    expect(neg.files(FORM)).toBe(false);
  });

  it("reports missing own_contributions when coverage is stated on a filing Form 8853, but not when own_contributions = 0", () => {
    const coverage = answer(ARCHER_MSA_KEYS.coverage, [
      { months: 12, coverage: "self-only", annualDeductible: 3500 },
    ]);
    const dist = [sa("d", { box1: 500 }), answer(ARCHER_MSA_KEYS.qualifiedMedicalExpenses, 500)];
    const missingOwn = evaluate([wagesNoCodeR, coverage, ...dist], [SINGLE]);
    expect(missingOwn.missing()).toContain(ARCHER_MSA_KEYS.ownContributions);
    const zeroOwn = evaluate(
      [wagesNoCodeR, coverage, answer(ARCHER_MSA_KEYS.ownContributions, 0), ...dist],
      [SINGLE],
    );
    expect(zeroOwn.missing()).not.toContain(ARCHER_MSA_KEYS.ownContributions);
  });
});

describe("8853-F8: MFS family limit share is clamped to [0, 1]", () => {
  it("monthlyLimitation clamps familyShare to [0, 1]", () => {
    const period: ArcherMsaCoveragePeriod = {
      months: 12,
      coverage: "family",
      annualDeductible: 6000,
    };
    expect(line3Limitation([period], 1.5)).toBe(4500);
    expect(line3Limitation([period], -0.25)).toBe(0);
  });

  it("audit example: MFS with family_limit_share = 1.5 caps line 3 and line 5 at $4,500", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        answer(ARCHER_MSA_KEYS.coverage, [
          { months: 12, coverage: "family", annualDeductible: 6000 },
        ]),
        answer(ARCHER_MSA_KEYS.familyLimitShare, 1.5),
        answer(ARCHER_MSA_KEYS.ownContributions, 5000),
        answer(ARCHER_MSA_KEYS.compensation, 100000),
      ],
      [MFS],
    );
    expect(run.value(FORM, "0.line.3_limitation")).toBe(4500);
    expect(run.value(FORM, "0.line.5_archer_msa_deduction")).toBe(4500);
  });
});

describe("8853-F20: post-year-of-death surviving spouse MA MSA distributions", () => {
  const olderTaxpayerFacts = [
    ...otherFacts.filter((fact) => fact.key !== "identity.dob"),
    row("identity", "identity.dob", "01/15/1957"),
  ];

  it("audit example: 68-year-old surviving spouse MA MSA (code 1, box4 > 0) routes to Section A with $0 additional tax", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        sa("ma-death", { box5: "MA MSA", box1: 10000, box3: "1", box4: 10000, owner: "taxpayer" }),
        answer(ARCHER_MSA_KEYS.qualifiedMedicalExpenses, 0),
      ],
      [SINGLE],
      olderTaxpayerFacts,
    );
    expect(run.value(FORM, "0.line.6a_total_archer_msa_distributions")).toBe(10000);
    expect(run.value(FORM, "0.line.8_taxable_archer_msa_distributions")).toBe(10000);
    expect(run.value(FORM, "0.line.9a_exception_additional_20_tax")).toBe(true);
    expect(run.value(FORM, "0.line.9b_additional_20_tax")).toBe(0);
    expect(run.value(FORM, "0.line.10_total_medicare_advantage_distributions")).toBeUndefined();
    expect(run.value(FORM, "0.line.13b_additional_50_tax")).toBeUndefined();
    expect(
      run.value("schedule-2", "1.line.17f_additional_tax_medicare_advantage_msa_distributions"),
    ).toBeUndefined();
  });

  it("explicit inheritedBySurvivingSpouse without box4 also routes to Section A", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        sa("ma-inherited", {
          box5: "MA MSA",
          box1: 5000,
          box3: "1",
          owner: "taxpayer",
          inheritedBySurvivingSpouse: true,
        }),
        answer(ARCHER_MSA_KEYS.qualifiedMedicalExpenses, 0),
      ],
      [SINGLE],
      olderTaxpayerFacts,
    );
    expect(run.value(FORM, "0.line.6a_total_archer_msa_distributions")).toBe(5000);
    expect(run.value(FORM, "0.line.9b_additional_20_tax")).toBe(0);
    expect(run.value(FORM, "0.line.10_total_medicare_advantage_distributions")).toBeUndefined();
  });

  it("guards any other MA MSA row with box4 > 0 in Section B as unsupported", () => {
    const run = evaluate(
      [wagesNoCodeR, sa("ma-code3-box4", { box5: "MA MSA", box1: 5000, box3: "3", box4: 10000 })],
      [SINGLE],
    );
    expect(run.field(FORM, "0.line.12_taxable_medicare_advantage_distributions")).toMatchObject({
      unsupported: true,
    });
  });
});

describe("8853-F21: multiple LTC periods in Section C", () => {
  it("audit example: two LTC periods (181 days at $200/day, 184 days at $500/day) yield $14,720 on line 26 and check more-than-one box", () => {
    const run = evaluate(
      [
        wagesNoCodeR,
        ltc("p", { box1: 128200, box4: true, box5: "chronically_ill" }),
        answer(LTC_KEYS.otherPayees, false),
        answer(LTC_KEYS.periods, [
          { payments: 36200, periodDays: 181, qualifiedServicesCosts: 0, reimbursements: 0 },
          { payments: 92000, periodDays: 184, qualifiedServicesCosts: 0, reimbursements: 0 },
        ]),
      ],
      [SINGLE],
    );
    expect(run.value(FORM, "1.header.more_than_one_section_c")).toBe(true);
    expect(run.value(FORM, "1.line.26_taxable_payments")).toBe(14720);
    expect(run.value("schedule-1", "0.line.8e")).toBe(14720);
    expect(run.missing()).toEqual([]);
  });

  it("guards medical.ltc.multiple_periods = true without structured periods, and guards malformed periods", () => {
    const flagged = evaluate(
      [
        wagesNoCodeR,
        ltc("p", { box1: 128200, box4: true, box5: "chronically_ill" }),
        answer(LTC_KEYS.otherPayees, false),
        answer(LTC_KEYS.multiplePeriods, true),
      ],
      [SINGLE],
    );
    expect(flagged.field(FORM, "1.line.26_taxable_payments")).toMatchObject({ unsupported: true });

    const malformed = evaluate(
      [
        wagesNoCodeR,
        ltc("p", { box1: 128200, box4: true, box5: "chronically_ill" }),
        answer(LTC_KEYS.otherPayees, false),
        answer(LTC_KEYS.periods, []),
      ],
      [SINGLE],
    );
    expect(malformed.field(FORM, "1.line.26_taxable_payments")).toMatchObject({
      unsupported: true,
    });
  });
});

describe("8853-F22: mixed 1099-LTC box 5 and mid-year terminal-illness redesignation", () => {
  it("audit example 1: box2 > 0 with box5 = terminally_ill and 2025 certification date after Jan 1 waits for preCertificationAdb and computes $23,980", () => {
    const baseFacts = [
      wagesNoCodeR,
      ltc("adb", {
        box1: 0,
        box2: 200000,
        box4: false,
        box5: "terminally_ill",
        box5DateCertified: "2025-07-01",
      }),
      answer(LTC_KEYS.otherPayees, false),
    ];
    const waiting = evaluate(baseFacts, [SINGLE]);
    expect(waiting.missing()).toContain(LTC_KEYS.preCertificationAdb);
    expect(waiting.value(FORM, "1.line.19_accelerated_death_benefits")).toBeUndefined();
    expect(waiting.value(FORM, "1.line.26_taxable_payments")).toBeUndefined();

    const split = evaluate(
      [
        ...baseFacts,
        answer(LTC_KEYS.preCertificationAdb, 100000),
        answer(LTC_KEYS.periodDays, 181),
        answer(LTC_KEYS.qualifiedServicesCosts, 0),
        answer(LTC_KEYS.reimbursements, 0),
      ],
      [SINGLE],
    );
    expect(split.value(FORM, "1.line.16_insured_terminally_ill_yes")).toBe(true);
    expect(split.value(FORM, "1.line.19_accelerated_death_benefits")).toBe(100000);
    expect(split.value(FORM, "1.line.20_total_per_diem_payments")).toBe(100000);
    expect(split.value(FORM, "1.line.21_per_day_limit_amount")).toBe(76020);
    expect(split.value(FORM, "1.line.26_taxable_payments")).toBe(23980);

    const zeroPre = evaluate([...baseFacts, answer(LTC_KEYS.preCertificationAdb, 0)], [SINGLE]);
    expect(zeroPre.value(FORM, "1.line.19_accelerated_death_benefits")).toBeUndefined();
    expect(zeroPre.value(FORM, "1.line.26_taxable_payments")).toBe(0);
    expect(zeroPre.missing()).not.toContain(LTC_KEYS.periodDays);
  });

  it("audit example 2: one chronically_ill form plus one blank-box5 ADB form asks insuredTerminallyIll instead of forcing line 16 No", () => {
    const baseFacts = [
      wagesNoCodeR,
      ltc("ltc-1", { box1: 24000, box4: true, box5: "chronically_ill" }),
      ltc("adb-2", { box1: 0, box2: 200000, box4: false, box5: undefined }),
      answer(LTC_KEYS.otherPayees, false),
      answer(LTC_KEYS.periodDays, 365),
      answer(LTC_KEYS.qualifiedServicesCosts, 0),
      answer(LTC_KEYS.reimbursements, 0),
    ];
    const waiting = evaluate(baseFacts, [SINGLE]);
    expect(waiting.missing()).toContain(LTC_KEYS.insuredTerminallyIll);
    expect(waiting.value(FORM, "1.line.16_insured_terminally_ill_no")).toBeUndefined();
    expect(waiting.value(FORM, "1.line.26_taxable_payments")).toBeUndefined();

    const terminal = evaluate(
      [...baseFacts, answer(LTC_KEYS.insuredTerminallyIll, true)],
      [SINGLE],
    );
    expect(terminal.value(FORM, "1.line.16_insured_terminally_ill_yes")).toBe(true);
    expect(terminal.value(FORM, "1.line.19_accelerated_death_benefits")).toBeUndefined();
    expect(terminal.value(FORM, "1.line.20_total_per_diem_payments")).toBe(24000);
    expect(terminal.value(FORM, "1.line.26_taxable_payments")).toBe(0);
  });
});
