/*
 * The corporation's Form 1118 and Schedule I answers (README.md): every name
 * and amount is invented. Two separate categories, general and foreign
 * branch, each with a Schedule I. No input documents: Form 1118 and Schedule
 * I have none (facts/kinds/corporateForeignTaxCredit.ts,
 * corporateForeignTaxCreditScheduleI.ts).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleIValue,
} from "../../../../src/facts/index.js";

export const FILER: Form1118FilerValue = {
  name: "Malkier Basin Energy Inc",
  identifyingNumber: "00-0001119",
  method: "accrued",
  taxableIncome: 9_000_000,
  usIncomeTax: 1_890_000,
};

const DATES = { dateAccrued: "2025-12-31", datePaid: "2026-03-31" };
const CFC_UK = "200071";
const CFC_NIGERIA = "200072";
const CFC_ANGOLA = "200073";
const PARTNERSHIP_UAE = "300045";

/* The general category's Schedule A, kept short: Schedule I carries the oil and gas detail. */
export const GENERAL: Form1118CategoryValue = {
  code: "GEN",
  rows: [
    {
      identifyingNumber: "Branch",
      country: "NO",
      sales: 3_400_000,
      deductions: { sales: 1_050_000 },
      taxes: { ...DATES, sales: 1_050_000 },
    },
    {
      identifyingNumber: CFC_UK,
      country: "UK",
      inclusions: 1_250_000,
      deductions: { other: 50_000 },
    },
    {
      identifyingNumber: CFC_NIGERIA,
      country: "NI",
      inclusions: 300_000,
      sales: 800_000,
      deductions: { sales: 300_000 },
      taxes: { ...DATES, sales: 300_000 },
    },
  ],
  /* Schedule G line B: Schedule I, Part II, line 4 of this category (GENERAL_SCHEDULE_I), stated until the join. */
  reductions: { foreignOilAndGas: 1_065_000 },
};

export const BRANCH: Form1118CategoryValue = {
  code: "FB",
  rows: [
    {
      identifyingNumber: "Branch",
      country: "CA",
      sales: 900_000,
      deductions: { sales: 250_000 },
      taxes: { ...DATES, sales: 120_000 },
    },
    {
      identifyingNumber: "Branch",
      country: "MX",
      sales: 500_000,
      deductions: { sales: 175_000 },
      taxes: { ...DATES, sales: 60_000 },
    },
  ],
  /* Schedule B, Part II, line 5: Schedule I, Part III, line 3 of this category (BRANCH_SCHEDULE_I), stated until the join; no Schedule K carryover. */
  carryover: 24_750,
};

/*
 * General category: six countries, a section 863(b) line and a loss in
 * Angola. The oil and gas taxes are above 21% of the income, so Part II
 * line 4 is a reduction and Part III stops at line 1.
 */
export const GENERAL_SCHEDULE_I: Form1118ScheduleIValue = {
  rows: [
    {
      identifyingNumber: "Branch",
      country: "NO",
      extractionIncome: 3_000_000,
      oilRelatedIncome: 400_000,
      allocableDeductions: 900_000,
      apportionedDeductions: 150_000,
      taxesPaidOrAccrued: 1_050_000,
    },
    {
      identifyingNumber: CFC_UK,
      country: "UK",
      inclusions: 1_250_000,
      apportionedDeductions: 50_000,
      taxesDeemedPaid: 380_000,
    },
    {
      identifyingNumber: CFC_NIGERIA,
      country: "NI",
      extractionIncome: 800_000,
      inclusions: 300_000,
      allocableDeductions: 260_000,
      apportionedDeductions: 40_000,
      taxesPaidOrAccrued: 300_000,
      taxesDeemedPaid: 90_000,
    },
    {
      identifyingNumber: PARTNERSHIP_UAE,
      country: "AE",
      oilRelatedIncome: 120_000,
      otherIncome: 450_000,
      allocableDeductions: 70_000,
      apportionedDeductions: 30_000,
      taxesPaidOrAccrued: 150_000,
    },
    {
      identifyingNumber: CFC_ANGOLA,
      country: "AO",
      extractionIncome: 200_000,
      allocableDeductions: 380_000,
      apportionedDeductions: 20_000,
      taxesPaidOrAccrued: 15_000,
    },
    {
      section863b: true,
      oilRelatedIncome: 250_000,
      allocableDeductions: 60_000,
      apportionedDeductions: 10_000,
      taxesPaidOrAccrued: 25_000,
    },
  ],
  recapture: 300_000,
};

/*
 * Foreign branch category: two countries whose taxes are below 21% of the
 * income, so Part II line 4 is 0 and Part III uses part of a carryover.
 */
export const BRANCH_SCHEDULE_I: Form1118ScheduleIValue = {
  rows: [
    {
      identifyingNumber: "Branch",
      country: "CA",
      oilRelatedIncome: 900_000,
      allocableDeductions: 200_000,
      apportionedDeductions: 50_000,
      taxesPaidOrAccrued: 120_000,
    },
    {
      identifyingNumber: "Branch",
      country: "MX",
      extractionIncome: 500_000,
      allocableDeductions: 150_000,
      apportionedDeductions: 25_000,
      taxesPaidOrAccrued: 60_000,
    },
  ],
  carryover: 40_000,
};
