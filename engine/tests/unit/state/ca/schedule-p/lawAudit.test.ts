/*
 * Schedule P (540) lines on their own, with a plain object for the lines each
 * binding reads (a gap is held as the Unsupported result itself, as
 * valueOrGap reads it). Law audit schedule-p-F4 (line 7), F5 (a gap in Part I
 * reaches line 14 and AMT), F6 (a gap in a credit row reaches the rows after
 * it) and F3 (the $5,000,000 business credit limitation across Sections A and B).
 */

import { describe, expect, it } from "vitest";
import {
  CA_PRISON_INMATE_LABOR_KEYS,
  isCaFilmCreditFactKey,
  makeCaFilmCreditFactKey,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { SCHEDULE_P_BINDINGS } from "../../../../../src/state/ca/schedule-p/bindings.js";
import {
  BUSINESS_USED_BEFORE_B2,
  businessCreditRoom,
  businessCreditRows,
} from "../../../../../src/state/ca/schedule-p/businessCreditLimit.js";
import type { SchedulePFilingInfo } from "../../../../../src/state/ca/schedule-p/filingInfo.js";
import { unsupported } from "../../../../../src/types.js";
import { lyrelleScenario as lyrelle } from "../../../../scenarios/synthetic/lyrelle/index.js";

type Lines = Record<string, unknown>;

const info = (extra: Partial<SchedulePFilingInfo> = {}): SchedulePFilingInfo =>
  ({ filingStatus: "single", mustFile: {}, ...extra }) as SchedulePFilingInfo;

function line(id: string, lines: Lines, filingInfo: SchedulePFilingInfo = info()): unknown {
  const bind = SCHEDULE_P_BINDINGS[id as keyof typeof SCHEDULE_P_BINDINGS] as (
    form: unknown,
    info: unknown,
  ) => unknown;
  return bind(lines, filingInfo);
}

const isGap = (value: unknown) =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * lyrelle with $150,000,000 of wages (Form 540 line 35 far above $5,000,000,
 * and line 3 above $6,000,000), one FTB 3541 certificate of the new program
 * (code 237, Section A2) carrying $3,000,000, and a $3,000,000 FTB 3507
 * carryover (line 4) with no qualifying wages this year.
 */
const lyrelleRow = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...lyrelle.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});
const studioW2 = lyrelle.facts.find((fact) => fact.category === "wages")!;
const bigBusinessCredits: TaxFactRow[] = [
  ...lyrelle.facts.filter((fact) => !isCaFilmCreditFactKey(fact.key) && fact !== studioW2),
  { ...studioW2, value: { ...(studioW2.value as object), box1: 150000000, box16: 150000000 } },
  lyrelleRow(makeCaFilmCreditFactKey("foxglove"), {
    certificateNumber: 5408,
    yearIssued: 2019,
    copyrightRegistrationNumber: "PA0002204561",
    source: "pass_through",
    credit: 0,
    carryoverFromPriorYear: 3000000,
    owner: {
      name: "Foxglove Road Productions LLC",
      idType: "fein",
      idNumber: "000005408",
      sosFileNumber: "201810115408",
    },
  }),
  lyrelleRow(CA_PRISON_INMATE_LABOR_KEYS.carryover, 3000000, "state_local_tax"),
  lyrelleRow(CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages, { wages: 0 }, "state_local_tax"),
];

/* A single filer who itemizes for California: Form 540 line 18 above the $5,706 standard deduction. */
const ITEMIZES = { "form-540.line.18_deductions": 30000 };

describe("line 7, the investment interest expense adjustment (schedule-p-F4)", () => {
  it("uses the stated 2024 AMT carryover when the regular carryover is 0", () => {
    /*
     * Regular FTB 3526: line 1 $6,000, line 2 $0, line 6 $10,000, line 8 $6,000.
     * AMT FTB 3526: line 2 $4,000, line 3 $10,000, line 8 $10,000; line 7 is 6,000 − 10,000.
     */
    const lines = {
      ...ITEMIZES,
      "form-3526.0.line.1_investment_interest_paid": 6000,
      "form-3526.0.line.2_disallowed_prior_year_interest": 0,
      "form-3526.0.line.4f_investment_income": 10000,
      "form-3526.0.line.5_investment_expenses": 0,
      "form-3526.0.line.6_net_investment_income": 10000,
      "form-3526.0.line.8_investment_interest_deduction": 6000,
    };
    const stated = info({ caAmtDisallowedInterestCarryover: 4000 });
    expect(line("0.line.7_investment_interest_adjustment", lines, stated)).toBe(-4000);
  });

  it("leaves the miscellaneous investment fees out of the AMT line 5", () => {
    /*
     * $14,000 of fees on Schedule CA line 21, $10,000 after the 2% floor (line 25).
     * Regular: line 5 $10,000, line 6 $5,000, line 8 $5,000. AMT: line 5 $0,
     * line 6 $15,000, line 8 $12,000; line 7 is 5,000 − 12,000.
     */
    const lines = {
      ...ITEMIZES,
      "schedule-ca.5.page2.job_expenses_21_amount": 14000,
      "schedule-ca.5.page2.job_expenses_25_net": 10000,
      "form-3526.0.line.1_investment_interest_paid": 12000,
      "form-3526.0.line.4f_investment_income": 15000,
      "form-3526.0.line.5_investment_expenses": 10000,
      "form-3526.0.line.6_net_investment_income": 5000,
      "form-3526.0.line.8_investment_interest_deduction": 5000,
    };
    expect(line("0.line.7_investment_interest_adjustment", lines)).toBe(-7000);
  });

  it("still waits for the AMT carryover when there is a regular one", () => {
    const lines = {
      ...ITEMIZES,
      "form-3526.0.line.1_investment_interest_paid": 6000,
      "form-3526.0.line.2_disallowed_prior_year_interest": 2000,
      "form-3526.0.line.4f_investment_income": 10000,
      "form-3526.0.line.5_investment_expenses": 0,
      "form-3526.0.line.6_net_investment_income": 10000,
      "form-3526.0.line.8_investment_interest_deduction": 8000,
    };
    expect(line("0.line.7_investment_interest_adjustment", lines)).toBeUndefined();
  });
});

describe("a gap on line 10 reaches line 14 and AMT (schedule-p-F5)", () => {
  const isoGap = unsupported("Forms 3921 on file and some shares sold in the year of exercise.");
  // A single filer with the $5,706 standard deduction and $150,000 of wages; line 10 has the gap.
  const lines: Lines = {
    "form-540.line.18_deductions": 5706,
    "0.line.1_standard_deduction": 5706,
    "0.line.10_iso_cqso": isoGap,
    "0.line.15_taxable_income": 144294,
  };

  it("makes line 14 the gap, not $5,706", () => {
    expect(line("0.line.14_total_adjustments_preferences", lines)).toEqual(isoGap);
  });

  it("carries the gap to lines 19, 21, 24 and 26", () => {
    const line14 = line("0.line.14_total_adjustments_preferences", lines);
    const line19 = line("1.line.19_combine_lines_14_through_18", {
      ...lines,
      "0.line.14_total_adjustments_preferences": line14,
    });
    expect(isGap(line19)).toBe(true);
    const line21 = line("1.line.21_alternative_minimum_taxable_income", {
      "1.line.19_combine_lines_14_through_18": line19,
    });
    expect(isGap(line21)).toBe(true);
    const line22 = line("1.line.22_exemption_amount", {
      "1.line.21_alternative_minimum_taxable_income": line21,
    });
    expect(isGap(line22)).toBe(true);
    const line23 = line("1.line.23_amti_less_exemption", {
      "1.line.21_alternative_minimum_taxable_income": line21,
      "1.line.22_exemption_amount": line22,
    });
    expect(isGap(line23)).toBe(true);
    const line24 = line("1.line.24_tentative_minimum_tax", {
      "1.line.23_amti_less_exemption": line23,
    });
    expect(isGap(line24)).toBe(true);
    const line26 = line("1.line.26_alternative_minimum_tax", {
      "1.line.24_tentative_minimum_tax": line24,
      "1.line.25_regular_tax_before_credits": 9858,
    });
    expect(isGap(line26)).toBe(true);
  });
});

describe("a gap in a credit row reaches the rows after it (schedule-p-F6)", () => {
  const rowGap = unsupported("A credit through a disregarded entity.");

  it("Section B2: the PTE credit on line 21 does not skip a gap on line 18", () => {
    // Line 11 is $10,000; lines 16 to 18 are a gap; FTB 3804-CR line 3 is $10,000.
    const lines: Lines = {
      "2.part3.11_tax_balance_col_c": 10000,
      "3.part3.16_tax_balance_col_c": rowGap,
      "3.part3.17_tax_balance_col_c": rowGap,
      "3.part3.18_tax_balance_col_c": rowGap,
      "form-3804-cr.0.part2.3_total_available_credit": 10000,
    };
    const pte = info({
      mustFile: { "form-540": { value: true }, "form-3804-cr": { value: true } },
    } as never);
    expect(isGap(line("3.part3.21_pte_elective_tax_credit_used_col_b", lines, pte))).toBe(true);
  });

  it("Section A1: line 5 does not skip a gap on line 4", () => {
    const lines: Lines = {
      "1.part3.3_excess_tax_offset_by_credits_col_c": 900,
      "1.part3.4_prison_inmate_labor_credit_col_c": rowGap,
      "1.part3.5_child_dependent_care_credit_col_a": 516,
    };
    expect(isGap(line("1.part3.5_child_dependent_care_credit_col_b", lines))).toBe(true);
  });

  it("line 11 does not skip a gap in Section A", () => {
    const lines: Lines = {
      "1.part3.1_tax_from_form_540_line_35": 10000,
      "1.part3.2_tentative_minimum_tax": 2000,
      "1.part3.3_excess_tax_offset_by_credits_col_c": 8000,
      "2.part3.6_tax_balance_col_c": rowGap,
    };
    expect(isGap(line("2.part3.11_tax_balance_col_c", lines))).toBe(true);
  });
});

describe("the $5,000,000 business credit limitation across Sections A and B (schedule-p-F3)", () => {
  it("leaves a business credit only what the rows before it left", () => {
    // Line 4 used $3,000,000: $2,000,000 is left for a $3,000,000 credit with $4,000,000 of tax.
    const rows = businessCreditRows([{ code: "237", available: 3000000 }], 4000000, 2000000);
    expect(rows[0]!.row).toEqual({
      available: 3000000,
      used: 2000000,
      balance: 2000000,
      carryover: 1000000,
    });
  });

  it("does not limit the low-income housing credit (code 172) nor count it", () => {
    const rows = businessCreditRows(
      [
        { code: "172", available: 1000000 },
        { code: "183", available: 6000000 },
      ],
      9000000,
      5000000,
    );
    expect(rows.map(({ row }) => row.used)).toEqual([1000000, 5000000]);
  });

  it("counts column (b) of line 4 and Section A2 before Section B2", () => {
    const lines = {
      "1.part3.4_prison_inmate_labor_credit_col_b": 3000000,
      "2.part3.6_credit_used_col_b": 1500000,
    };
    expect(businessCreditRoom(lines, BUSINESS_USED_BEFORE_B2)).toBe(500000);
  });

  it("on a whole return: a $3,000,000 FTB 3507 carryover and a $3,000,000 FTB 3541 credit use $5,000,000", () => {
    const run = evaluateScenario({
      filing: { id: "schedule-p-business-limit", taxYear: lyrelle.taxYear },
      facts: bigBusinessCredits,
      decisions: lyrelle.decisions,
      authEmail: null,
    });
    const value = (id: string) => {
      const found = run.forms
        .get("schedule-p")
        ?.fields.find((each) => each.fieldId === `schedule-p.${id}`)?.result;
      return found?.ok ? found.value : found;
    };
    expect(value("1.part3.4_prison_inmate_labor_credit_col_b")).toBe(3000000);
    expect(value("2.part3.6_credit_code")).toBe("237");
    expect(value("2.part3.6_credit_amount_col_a")).toBe(3000000);
    expect(value("2.part3.6_credit_used_col_b")).toBe(2000000);
    expect(value("2.part3.6_credit_carryover_col_d")).toBe(1000000);
  });
});
