/*
 * Prior-year California return facts, entity-scoped carryover rosters (K-1s,
 * rentals, Schedule C businesses), and recurring-source checklists extracted
 * from a prior-year (2024) return PDF (issue #79).
 */

import type { FilingStatus } from "../../values.js";
import type { CaNolCarryoverRow } from "./caNetOperatingLoss.js";
import type { CaPriorYearAmtExclusionsFactValue } from "./caPriorYearAmt.js";

export interface PriorYearForm540Lines {
  /** Line 17: California AGI (FTB 5805 line 5 110% threshold). */
  line17?: number;
  /** Line 19: California taxable income. */
  line19?: number;
  line31?: number;
  /** Line 34: tax on lump-sum/accumulation distributions (subtracted on FTB 5805). */
  line34?: number;
  /** Line 48: tax after credits (FTB 5805 base). */
  line48?: number;
  /** Line 61: California AMT. */
  line61?: number;
  /** Line 62: Mental Health Services Tax. */
  line62?: number;
  /** Line 63: other taxes and credit recapture. */
  line63?: number;
  /** IRC Section 453A interest portion of line 63 (added on FTB 5805 line 5). */
  line63Section453AInterest?: number;
  /** Line 64: total California tax. */
  line64?: number;
  /** Line 71: California income tax withheld. */
  line71?: number;
  /** Line 73: other withholding (e.g. Form 592-B / 593). */
  line73?: number;
  line97?: number;
  /** Line 98: overpayment applied to 2025 estimated tax. */
  line98?: number;
  line100?: number;
}

export interface PriorYearForm540FactValue {
  returnYear: number;
  returnForm: "540" | "540nr";
  filingStatus?: FilingStatus;
  lines: PriorYearForm540Lines;
}

export interface PriorYearScheduleDCaFactValue {
  returnYear: number;
  /** California capital loss carryover to 2025 (Schedule D (540) line 6), positive. */
  capitalLossCarryover: number;
}

export interface PriorYearSchedulePCaFactValue {
  returnYear: number;
  /** Part II line 26 (540) or line 45 (540NR): 2024 California AMT. */
  amt?: number;
  /** Part III line 10 column (d): unused AMT credit carryover from 2024. */
  creditCarryover?: number;
  exclusions?: CaPriorYearAmtExclusionsFactValue;
}

export interface PriorYearFtb3526FactValue {
  returnYear: number;
  /** Line 7: California disallowed investment interest carryover to 2025. */
  line7: number;
}

export interface PriorYearFtb3805vFactValue {
  returnYear: number;
  carryovers: CaNolCarryoverRow[];
}

export interface PriorYearK1Carryover {
  entityName: string;
  ein?: string;
  entityType?: "1065" | "1120-S" | "1041";
  owner?: "taxpayer" | "spouse" | "joint";
  finalInPriorYear?: boolean;
  /** Ending stock or partner basis at year-end 2024 → beginning 2025 basis. */
  endingBasis?: number;
  suspendedBasisLoss?: number;
  suspendedAtRiskLoss?: number;
  suspendedPassiveLoss?: number;
  caSuspendedPassiveLoss?: number;
  excessBusinessInterestCarryforward?: number;
}

export interface PriorYearRentalCarryover {
  description: string;
  address?: string;
  propertyType?: string;
  ubia?: number;
  suspendedPassiveLoss?: number;
  caSuspendedPassiveLoss?: number;
  homeOperatingCarryover?: number;
  homeDepreciationCarryover?: number;
  priorYearDepreciation?: number;
  caPriorYearDepreciation?: number;
}

export interface PriorYearBusinessCarryover {
  name: string;
  principalBusiness?: string;
  businessCode?: string;
  ein?: string;
  owner?: "taxpayer" | "spouse";
  homeOfficeOperatingCarryover?: number;
  homeOfficeDepreciationCarryover?: number;
  suspendedAtRiskLoss?: number;
  priorYearDepreciation?: number;
  caPriorYearDepreciation?: number;
}

/**
 * Activity-scoped carryovers extracted from 2024 Schedule C, Schedule E,
 * Form 8582, FTB 3801, Form 7203 / Partner Basis Worksheets, Form 8829,
 * and Form 4562. Held here until matched to the 2025 activity (or flagged
 * as disposed/closed in 2025).
 */
export interface PriorYearEntityCarryoversFactValue {
  returnYear: number;
  k1s?: PriorYearK1Carryover[];
  rentals?: PriorYearRentalCarryover[];
  businesses?: PriorYearBusinessCarryover[];
}

/**
 * Lightweight 2024 payer/activity map used by Cade as an intake organizer
 * ("Last year you had interest from Goldman Sachs and a household employee...").
 */
export interface PriorYearRecurringSourcesFactValue {
  returnYear: number;
  w2Employers?: string[];
  interestPayers?: string[];
  dividendPayers?: string[];
  retirementPayers?: string[];
  childcareProviders?: string[];
  mortgageLenders?: string[];
  hasHouseholdEmployee?: boolean;
  hasForeignAccounts?: boolean;
  /** Form codes detected in the uploaded 2024 return packet. */
  formsPresent?: string[];
}
