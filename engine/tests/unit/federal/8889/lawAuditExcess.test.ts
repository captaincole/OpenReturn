/*
 * Law-audit findings 8889-F7, F8, F11 and F12 (docs/law-audit/fixes/8889.md):
 * the contributions above the limit, the employer's contributions and the
 * earnings on a withdrawn excess. Each test is the finding's dollar example on
 * the carlinya scenario (harness.ts).
 */

import { describe, expect, it } from "vitest";
import {
  makeTaxFavoredAccountsFactKey,
  type HsaDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { ScheduleCaFilingInfo } from "../../../../src/state/ca/schedule-ca/filingInfo.js";
import { movingExpenseBindings } from "../../../../src/state/ca/schedule-ca/movingExpenses.js";
import {
  FORM,
  SA_KEY,
  SINGLE,
  SPOUSE_W2,
  TAXPAYER_W2,
  answer,
  base,
  born1985,
  evaluate,
  noCodeW,
  spouse,
  taxpayer,
  w2WithCodeW,
} from "./harness.js";

const LINE_8 = "0.line.8_additional_tax_iras_tax_favored_accounts";
const LINE_8Z = "0.line.8z";
const born1985Taxpayer = answer("identity.dob", "04/04/1985", "identity");
const accounts = (owner: "taxpayer" | "spouse", value: object) =>
  answer(makeTaxFavoredAccountsFactKey(owner), value, "retirement");
const partVII = (run: ReturnType<typeof evaluate>, owner: "taxpayer" | "spouse") =>
  run.info.form5329Filers?.find((filer) => filer.owner === owner)?.accounts.partVII;
/* Line 8z with no HSA item: carlinya's own line 8z. */
const baseLine8z = evaluate([...noCodeW]).value("schedule-1", LINE_8Z);
const plus8z = (amount: number) => (typeof baseLine8z === "number" ? baseLine8z + amount : amount);

describe("8889-F7: own contributions above the limit", () => {
  /* Self-only all year, under 55, $5,000 contributed outside payroll, not withdrawn. */
  const run = evaluate(
    [
      ...noCodeW,
      born1985Taxpayer,
      answer(taxpayer.coverageType, "self-only"),
      answer(taxpayer.coverageMonths, 12),
      answer(taxpayer.ownContributions, 5000),
      accounts("taxpayer", { hsaYearEndValue: 9000 }),
    ],
    [SINGLE],
  );

  it("line 13 is $4,300; Form 5329 line 47 is $700 and Schedule 2 line 8 takes 6%, $42", () => {
    expect(run.value(FORM, "0.line.13_hsa_deduction")).toBe(4300);
    expect(run.files("form-5329")).toBe(true);
    expect(run.value("schedule-2", LINE_8)).toBe(42);
  });
});

describe("8889-F7: the spouse's 2025 room absorbs the spouse's prior-year excess", () => {
  /* Each spouse self-only all year; the spouse put in $3,000 and carried a $500 excess. */
  const run = evaluate([
    ...born1985,
    w2WithCodeW(TAXPAYER_W2, 0),
    w2WithCodeW(SPOUSE_W2, 0),
    answer(taxpayer.coverageType, "self-only"),
    answer(taxpayer.coverageMonths, 12),
    answer(taxpayer.ownContributions, 1000),
    answer(spouse.coverageType, "self-only"),
    answer(spouse.coverageMonths, 12),
    answer(spouse.ownContributions, 3000),
    accounts("spouse", { hsaPriorExcess: 500, hsaYearEndValue: 9000 }),
  ]);

  it("the spouse's line 13 is $3,000 + $500; the taxpayer's stays $1,000", () => {
    expect(partVII(run, "spouse")?.kind).toBe("lines");
    expect(run.value("schedule-1", "1.line.13")).toBe(4500);
  });
});

describe("8889-F8: employer contributions above line 8", () => {
  /* Self-only January to June, not eligible on December 1, code W $3,000, nothing withdrawn. */
  const run = (facts: TaxFactRow[]) =>
    evaluate(
      [
        w2WithCodeW(TAXPAYER_W2, 3000),
        noCodeW[1],
        born1985Taxpayer,
        answer(taxpayer.coverageType, "self-only"),
        answer(taxpayer.coverageMonths, 6),
        answer(taxpayer.eligibleOnDecember1, false),
        answer(taxpayer.ownContributions, 0),
        accounts("taxpayer", { hsaYearEndValue: 9000 }),
        ...facts,
      ],
      [SINGLE],
    );

  it("asks whether W-2 box 1 already holds the $850 excess", () => {
    expect(run([]).missing()).toContain(taxpayer.excessEmployerInWages);
  });

  it("not in box 1: $850 is other income on line 8z, and 6% of it, $51, is the excise tax", () => {
    const open = run([answer(taxpayer.excessEmployerInWages, false)]);
    expect(open.value("schedule-1", LINE_8Z)).toBe(plus8z(850));
    expect(open.value("schedule-2", LINE_8)).toBe(51);
  });

  it("in box 1: line 8z is unchanged and the tax is still $51", () => {
    const inWages = run([answer(taxpayer.excessEmployerInWages, true)]);
    expect(inWages.value("schedule-1", LINE_8Z)).toBe(baseLine8z);
    expect(inWages.value("schedule-2", LINE_8)).toBe(51);
  });

  it("California's line 1h column C adds only the code W the federal return does not hold", () => {
    const info = {
      ...run([answer(taxpayer.excessEmployerInWages, false)]).info,
      hsaEmployerContributions: 3000,
    } as unknown as ScheduleCaFilingInfo;
    const line1h = movingExpenseBindings["0.line.1h_additions"] as (
      f: unknown,
      i: unknown,
    ) => unknown;
    expect(line1h({}, info)).toBe(2150);
  });
});

describe("8889-F11: the Employer Contribution Worksheet", () => {
  /* Code W $3,000, of which $500 was the employer's 2024 contribution; $1,800 own; self-only all year. */
  const run = (facts: TaxFactRow[]) =>
    evaluate(
      [
        w2WithCodeW(TAXPAYER_W2, 3000),
        noCodeW[1],
        born1985Taxpayer,
        answer(taxpayer.coverageType, "self-only"),
        answer(taxpayer.coverageMonths, 12),
        answer(taxpayer.ownContributions, 1800),
        ...facts,
      ],
      [SINGLE],
    );

  it("line 9 is $3,000 − $500 = $2,500; line 12 and line 13 are $1,800", () => {
    const worksheet = run([answer(taxpayer.employerPriorYearInCodeW, 500)]);
    expect(worksheet.value(FORM, "0.line.9_employer_contributions")).toBe(2500);
    expect(worksheet.value(FORM, "0.line.12_subtract_line11_from_line8")).toBe(1800);
    expect(worksheet.value(FORM, "0.line.13_hsa_deduction")).toBe(1800);
  });

  it("2025 contributions paid in 2026 are added: $3,000 + $200 = $3,200", () => {
    const later = run([answer(taxpayer.employerPaidNextYear, 200)]);
    expect(later.value(FORM, "0.line.9_employer_contributions")).toBe(3200);
  });
});

describe("8889-F12: earnings on a withdrawn excess contribution", () => {
  const sa: HsaDistributionFactValue = {
    ...(base.facts.find((fact) => fact.key === SA_KEY)!.value as HsaDistributionFactValue),
    box1: 730,
    box2: 30,
    box3: "2",
  };
  const run = evaluate(
    [
      ...noCodeW,
      born1985Taxpayer,
      answer(taxpayer.coverageType, "self-only"),
      answer(taxpayer.coverageMonths, 12),
      answer(taxpayer.ownContributions, 0),
      answer(taxpayer.distributionsAllQualified, false),
      answer(taxpayer.qualifiedMedicalExpensesPaid, 0),
      answer(taxpayer.rolledOverOrExcessWithdrawn, 730),
      answer(SA_KEY, sa),
    ],
    [SINGLE],
  );

  it("line 16 is $0 and the $30 of box 2 is other income on line 8z", () => {
    expect(run.value(FORM, "0.line.16_taxable_hsa_distributions")).toBe(0);
    expect(run.value("schedule-1", LINE_8Z)).toBe(plus8z(30));
    expect(String(run.value("schedule-1", "0.line.8z_type"))).toContain("HSA");
  });
});
