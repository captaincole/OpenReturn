/*
 * Prior-year return document facts (issue #79): raw values read directly off a
 * prior-year (2024) federal or California return PDF by the ingest workflow.
 *
 * Keeping 2024 return values under `prior_year_return.*` preserves both years'
 * truth when something changed between 2024 and 2025 (address, filing status,
 * occupation, dependents). Pure engine worksheets in `worksheets/priorYear/`
 * derive the 2025 inputs (Form 2210 line 8, FTB 5805 line 5, Capital Loss
 * Carryover, State Refund baseline, AMT/QBI/NOL carryovers) bottom-up inside
 * `evaluateScenario()`.
 */

import type { FilingStatus } from "../../values.js";
import type { NolCarryoverRow } from "./netOperatingLoss.js";
import type { PriorYearForm6251 } from "./priorYearMinimumTax.js";

export const PRIOR_YEAR_RETURN_CATEGORY = "prior_year_return";

export const PRIOR_YEAR_RETURN_KEYS = {
  form1040: "prior_year_return.form_1040",
  schedule1: "prior_year_return.schedule_1",
  schedule2: "prior_year_return.schedule_2",
  schedule3: "prior_year_return.schedule_3",
  scheduleA: "prior_year_return.schedule_a",
  scheduleD: "prior_year_return.schedule_d",
  form6251: "prior_year_return.form_6251",
  form8801: "prior_year_return.form_8801",
  form8606Taxpayer: "prior_year_return.form_8606.taxpayer",
  form8606Spouse: "prior_year_return.form_8606.spouse",
  form4952: "prior_year_return.form_4952",
  form8995: "prior_year_return.form_8995",
  form1116: "prior_year_return.form_1116",
  nol: "prior_year_return.nol",
  charitableCarryover: "prior_year_return.charitable_carryover",
  form540: "prior_year_return.form_540",
  scheduleDCa: "prior_year_return.schedule_d_ca",
  schedulePCa: "prior_year_return.schedule_p_ca",
  ftb3526: "prior_year_return.ftb_3526",
  ftb3805v: "prior_year_return.ftb_3805v",
  entityCarryovers: "prior_year_return.entity_carryovers",
  recurringSources: "prior_year_return.recurring_sources",
} as const;

export interface PriorYearPersonInfo {
  firstName?: string;
  lastName?: string;
  /** Redacted or missing SSNs must be omitted, never replaced with placeholders. */
  ssn?: string;
  occupation?: string;
  bornBeforeThreshold?: boolean;
  blind?: boolean;
}

export interface PriorYearAddress {
  street?: string;
  apt?: string;
  city?: string;
  state?: string;
  zip?: string;
}

export interface PriorYearDependent {
  firstName?: string;
  lastName?: string;
  ssn?: string;
  relationship?: string;
  childTaxCredit?: boolean;
  creditForOtherDependents?: boolean;
}

/** 2024 Form 1040 lines printed on pages 1–2. */
export interface PriorYearForm1040Lines {
  line1z?: number;
  line2a?: number;
  line2b?: number;
  line3a?: number;
  line3b?: number;
  line4b?: number;
  line5b?: number;
  line6b?: number;
  line7?: number;
  line8?: number;
  line9?: number;
  line10?: number;
  /** 2024 AGI (Form 1040 line 11). */
  line11?: number;
  /** 2024 standard deduction or Schedule A itemized deductions (line 12). */
  line12?: number;
  /** 2024 QBI deduction (line 13). */
  line13?: number;
  /** 2024 taxable income (line 15); may be negative when refigured for carryover worksheets. */
  line15?: number;
  line16?: number;
  line19?: number;
  line20?: number;
  /** Tax after nonrefundable credits (line 22) — base for Form 2210 line 8. */
  line22?: number;
  /** Other taxes from Schedule 2 line 21 (line 23). */
  line23?: number;
  /** Total tax (line 24). */
  line24?: number;
  line25d?: number;
  line26?: number;
  /** Refundable credits subtracted on Form 2210 line 8. */
  line27?: number;
  line28?: number;
  line29?: number;
  line31?: number;
  line34?: number;
  /** Overpayment applied to next year's (2025) estimated tax (line 36). */
  line36?: number;
  line37?: number;
}

export interface PriorYearForm1040FactValue {
  returnYear: number;
  filingStatus?: FilingStatus;
  taxpayer?: PriorYearPersonInfo;
  spouse?: PriorYearPersonInfo;
  address?: PriorYearAddress;
  dependents?: PriorYearDependent[];
  spouseItemizesSeparate?: boolean;
  digitalAssets?: boolean;
  /** True when the 2024 return itemized deductions on Schedule A. */
  itemized?: boolean;
  filedForm2555?: boolean;
  preparerName?: string;
  preparerSoftware?: string;
  lines: PriorYearForm1040Lines;
}

/**
 * 2024 Schedule 1 (Form 1040) Part I (additional income -> 1040 line 8) and
 * Part II (adjustments -> 1040 line 10) for workpaper breakdown and intake signals.
 */
export interface PriorYearSchedule1FactValue {
  returnYear: number;
  line1?: number;
  line2a?: number;
  line3?: number;
  line4?: number;
  line5?: number;
  line6?: number;
  line7?: number;
  line8z?: number;
  line10?: number;
  line13?: number;
  line15?: number;
  line16?: number;
  line17?: number;
  line20?: number;
  line21?: number;
  line26?: number;
}

/**
 * 2024 Schedule 2 (Form 1040) lines needed by Form 2210 line 8
 * (irs-2210-inst-2025::sec::line-8::b01, ::line-19::b02).
 */
export interface PriorYearSchedule2FactValue {
  returnYear: number;
  line2?: number;
  line4?: number;
  line5?: number;
  line6?: number;
  /** Line 8: additional tax on IRAs/other tax-favored accounts (Form 5329). */
  line8?: number;
  /** Line 9: household employment taxes (Schedule H). */
  line9?: number;
  /** Line 10: repayment of first-time homebuyer credit (included in 2024 Form 2210 line 8). */
  line10?: number;
  line11?: number;
  line12?: number;
  line13?: number;
  line14?: number;
  line15?: number;
  line16?: number;
  line17a?: number;
  line17b?: number;
  line17c?: number;
  line17d?: number;
  line17e?: number;
  line17f?: number;
  line17g?: number;
  line17h?: number;
  line17i?: number;
  line17j?: number;
  line17k?: number;
  line17l?: number;
  line17z?: number;
  line19?: number;
  line21?: number;
}

/** 2024 Schedule 3 (Form 1040) lines needed by Form 2210 line 8 and Form 8801 line 12. */
export interface PriorYearSchedule3FactValue {
  returnYear: number;
  /** Foreign tax credit (Form 8801 line 12 when election without Form 1116). */
  line1?: number;
  line8?: number;
  /** Net premium tax credit (Form 8962) — subtracted on Form 2210 line 8. */
  line9?: number;
  line10?: number;
  line11?: number;
  /** Credit for federal tax on fuels (Form 4136) — subtracted on Form 2210 line 8. */
  line12?: number;
  /** Section 1341(a)(5)(B) repayment credit — subtracted on Form 2210 line 8. */
  line13d?: number;
  line15?: number;
}

/** 2024 Schedule A (Form 1040) lines needed by the 2025 State Refund Worksheet. */
export interface PriorYearScheduleAFactValue {
  returnYear: number;
  /** Box 5a checked: deducted general sales taxes instead of income taxes. */
  electedGeneralSalesTax?: boolean;
  line1?: number;
  line4?: number;
  line5a?: number;
  line5b?: number;
  line5c?: number;
  /** Line 5d: total state and local taxes paid before the $10,000 cap. */
  line5d?: number;
  /** Line 5e: state and local tax deduction after the cap. */
  line5e?: number;
  line8a?: number;
  line9?: number;
  line11?: number;
  line12?: number;
  line13?: number;
  line14?: number;
  /** Line 17: total itemized deductions. */
  line17?: number;
}

/** 2024 Schedule D (Form 1040) lines + any printed preparer carryover worksheet. */
export interface PriorYearScheduleDFactValue {
  returnYear: number;
  line6?: number;
  /** Net short-term capital gain or (loss) — signed. */
  line7?: number;
  line14?: number;
  /** Net long-term capital gain or (loss) — signed. */
  line15?: number;
  /** Combined net gain or (loss) — signed. */
  line16?: number;
  line18?: number;
  line19?: number;
  /** Capital loss deduction on Form 1040 line 7 — negative or zero (e.g. -3000). */
  line21?: number;
  /** Values printed on a preparer's 2024→2025 Capital Loss Carryover Worksheet, if attached. */
  printedCarryover?: {
    shortTerm?: number;
    longTerm?: number;
  };
}

export interface PriorYearForm6251ReturnFactValue extends PriorYearForm6251 {
  returnYear: number;
}

export interface PriorYearForm8801ReturnFactValue {
  returnYear: number;
  /** Line 26: minimum tax credit carryforward to 2025. */
  line26: number;
}

export interface PriorYearForm8606ReturnFactValue {
  returnYear: number;
  owner: "taxpayer" | "spouse";
  /** Line 14: total basis in traditional IRAs carried to 2025 Form 8606 line 2. */
  line14: number;
}

export interface PriorYearForm4952ReturnFactValue {
  returnYear: number;
  /** Line 7: disallowed investment interest expense carried to 2025 line 2. */
  line7: number;
}

export interface PriorYearForm8995ReturnFactValue {
  returnYear: number;
  formKind: "8995" | "8995-A";
  /** Form 8995 line 16 or Schedule C (Form 8995-A) line 6, positive. */
  qbiLossCarryforward?: number;
  /** Form 8995 line 17 or Form 8995-A line 40, positive. */
  reitPtpLossCarryforward?: number;
}

export interface PriorYearForm1116ReturnFactValue {
  returnYear: number;
  passiveCarryover?: number;
  generalCarryover?: number;
  passiveByYear?: Partial<Record<string, number>>;
  generalByYear?: Partial<Record<string, number>>;
}

export interface PriorYearNolReturnFactValue {
  returnYear: number;
  carryovers: NolCarryoverRow[];
}

export interface PriorYearCharitableCarryoverFactValue {
  returnYear: number;
  totalCarryover: number;
  cashCarryover?: number;
  noncashCarryover?: number;
  fromForm8283Gift?: boolean;
}
