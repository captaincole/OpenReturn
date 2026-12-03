/*
 * Form 3115: one fact per change in accounting method whose year of change is
 * 2025, so its Form 3115 files with this return. "Ordinarily, you are
 * required to file a separate Form 3115 for each accounting method change"
 * (irs-3115-inst-2025::sec::method-change-procedures::b02). The applicant is
 * the individual, and the change is the method of one activity on the return:
 * a Schedule C business, a Schedule F farm or a Schedule E rental, named by
 * its fact key. The taxpayer states every answer; no information return
 * prints them.
 *
 * The 2025 part of the section 481(a) adjustment goes on the activity's own
 * schedule (federal/3115/placement.ts), so the business, farm or rental fact
 * states its other income and other expenses without it. A change of an
 * earlier year whose positive adjustment is still being spread is not a fact
 * here: its 2025 part is the activity's stated other income.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Never stated: a Form 3115 change holds the lines of its activity's schedule
 * that receive the adjustment and the lines that add them. "waits": the
 * change lacks an answer (federal/3115/placement.ts). "gap": Form 3115 does
 * not file, so the adjustment is not placed (federal/3115/declined.ts).
 */
export type MethodChangeHold = { kind: "waits" } | { kind: "gap"; reason: string };

/* A row of Schedule A, line 2, or of the line 26 statement: an amount with its effect on income. */
export interface AdjustmentComponent {
  description: string;
  /* An increase in income (+) or a decrease (−), as line 26 and line 2h print it. */
  amount: number;
}

export type OverallMethod = "cash" | "accrual" | "hybrid";

/*
 * Schedule A, Part I: the change in overall method. Each line 2 amount is as
 * of the close of 2024, with its effect on income: + when the change adds it
 * to income, − when it takes it off (line-2h::b01, the example: accrued
 * income +$250,000, accrued expenses ($75,000)). Absent: none.
 */
export interface OverallMethodChange {
  presentMethod: OverallMethod;
  proposedMethod: OverallMethod;
  incomeAccruedNotReceived?: number;
  incomeReceivedBeforeEarned?: number;
  expensesAccruedNotPaid?: number;
  prepaidExpensesDeducted?: number;
  suppliesOnHand?: number;
  inventoryOnHand?: number;
  /* Line 2g: other amounts, with the description the line asks for. */
  other?: AdjustmentComponent;
  /* Line 3: the recurring item exception under section 461(h)(3) is also requested. Line 5 follows from the DCNs (federal/3115/adjustment.ts). */
  recurringItemException: boolean;
}

/* Schedule D, Part I: long-term contracts. Each answer that the form asks only after another is absent otherwise. */
export interface LongTermContractChange {
  areLongTermContracts: boolean;
  allQualifyForExemption?: boolean;
  percentageOfCompletionCostToCost: boolean;
  simplifiedCostToCost?: boolean;
  exemptContractPercentageOfCompletion?: boolean;
  manufacturingContracts: boolean;
  costPlusContracts: boolean;
  federalContracts: boolean;
}

export type IdentificationMethod = "specific_identification" | "fifo" | "lifo" | "other";
export type ValuationMethod =
  "cost" | "lower_of_cost_or_market" | "retail_cost" | "retail_lower_of_cost_or_market" | "other";

/* One column of the line 4a chart. */
export interface InventoryMethodColumn {
  identification?: IdentificationMethod;
  valuation?: ValuationMethod;
}

/* Schedule D, Part II: valuing inventories. */
export interface InventoryChange {
  subjectToSection263A: boolean;
  /* Line 3b, asked only when line 3a is Yes. */
  presentMethodCompliesWith263A?: boolean;
  /* Line 4a: the methods being changed (present, proposed) and the method of the goods not being changed. */
  present: InventoryMethodColumn;
  proposed: InventoryMethodColumn;
  notChanged?: InventoryMethodColumn;
  /* Line 4b: the value at the end of 2024 under the present and the proposed method. */
  endingValuePresent: number;
  endingValueProposed: number;
  /* Line 6: an AFS cost offset or advance payment cost offset method is used or adopted. */
  costOffsetMethod: boolean;
}

/*
 * A cell of Schedule D, Part III, Sections B and C: "included" is a checked
 * box (the cost is fully included, to the extent required), "not_incurred" is
 * "N/A". An absent cell is a box left blank: "If a box is not checked, it is
 * assumed that those costs are not fully included to the extent required"
 * (irs-3115-face-2025::sec::section-b-direct-and-indirect-costs-required-to-be-allocated::b01).
 */
export type CostMark = "included" | "not_incurred";

export interface CostCell {
  present?: CostMark;
  proposed?: CostMark;
}

/* Schedule D, Part III: the rows of Sections B (1 to 28) and C (1 to 11), by row number. */
export interface CostAllocation {
  sectionB: Readonly<Record<number, CostCell>>;
  sectionC?: Readonly<Record<number, CostCell>>;
}

/* Schedule E: a change in depreciation or amortization. */
export interface DepreciationChange {
  cladr: boolean;
  /* Line 2: the Code section that requires the depreciation to be capitalized; absent: No. */
  capitalizedUnderSection?: string;
  /* Line 3: the election made for the property; absent: No. */
  electionMade?: string;
  /* Line 4b, asked only for residential rental property. */
  livedInBeforeRenting?: boolean;
  publicUtilityProperty: boolean;
}

/* Line 7b, the categories other than "Not under exam" and "Audit protection at end of exam", which the engine derives. */
export type AuditProtectionCategory =
  | "three_month_window"
  | "120_day_window"
  | "method_not_before_director"
  | "negative_adjustment"
  | "other";

/* Line 6c, or line 8c with its two boxes. */
export interface ExaminationContact {
  name: string;
  phone: string;
  taxYears: string;
}

export interface AccountingMethodChangeFactValue {
  /* The fact key of the business, farm or rental whose method changes. */
  activityKey: string;
  /* Part I (an automatic change) or Part III (a non-automatic change). */
  automatic: boolean;
  /* Line 1a: the designated automatic accounting method change numbers, at most 12. */
  dcns?: string[];
  /* Line 1b: an automatic change with no DCN: its description and the guidance that provides it. */
  otherAutomaticChange?: string;
  /* The type of change box on page 1; "other" is for a non-automatic change only, with its description. */
  changeType?: "depreciation" | "financial_products" | "other";
  otherChangeDescription?: string;
  correspondenceByFaxOrEmail: boolean;
  /* A representative who is the contact person, with a Form 2848 attached (contact-person::b01). Absent: the taxpayer. */
  representative?: { name: string; phone: string };
  /* Lines 2 and 3, automatic changes only. */
  eligibilityRulesRestrict?: boolean;
  allInformationProvided?: boolean;
  /* Line 4. */
  ceasesTradeOrBusiness: boolean;
  /* Lines 6a to 6d: the details only when under examination. */
  underExamination: boolean;
  issueUnderConsideration?: boolean;
  examiningAgent?: ExaminationContact;
  copyToExaminingAgent?: boolean;
  /* Line 7a: "both" when one item has audit protection and another does not (line-7a::b02). */
  auditProtection: "yes" | "no" | "both";
  auditProtectionCategories?: AuditProtectionCategory[];
  /* Line 7b, the 120-day window: the date the examination ended, YYYY-MM-DD. */
  examinationEndedOn?: string;
  /* Lines 8a to 8d. */
  beforeAppealsOrCourt: boolean;
  issueBeforeAppeals?: boolean;
  appealsContact?: ExaminationContact & { appealsOfficer: boolean; counselForGovernment: boolean };
  copyToAppeals?: boolean;
  /* Lines 11a and 12. */
  priorChangeWithinFiveYears: boolean;
  pendingRequest: boolean;
  /* Lines 17 and 18. */
  proposedMethodInBooks: boolean;
  requestsConference: boolean;
  /* Lines 19a and 19b: gross receipts of the 1st, 2nd and 3rd (and 4th) tax years before 2025. */
  grossReceipts?: number[];
  /*
   * The applicant is a tax shelter (section 448(d)(3)), which may not use the
   * cash method or a small business exception. Asked only for a change to the
   * cash or a hybrid method or a small business DCN (federal/3115/smallBusiness.ts).
   */
  taxShelter?: boolean;
  /* Lines 20 and 24a, non-automatic changes only. */
  describedAsAutomatic?: boolean;
  userFee?: number;
  /* Line 25: the change is made on a cut-off basis, with no section 481(a) adjustment. */
  cutOffBasis: boolean;
  /*
   * Line 25 of a Form 3115 that changes several items, with cutOffBasis false:
   * at least one item is changed on a cut-off or modified cut-off basis, and
   * line 26 is the adjustment of the others (line-25::b03: "check both 'Yes'
   * and 'No'"). Absent: no item is.
   */
  someItemsCutOff?: boolean;
  /* Line 26 when the change has no Schedule A: the statement's components (an empty list: $0). */
  adjustmentComponents?: AdjustmentComponent[];
  /* Line 27: the remaining portion of a prior change's adjustment taken in 2025; 0: No. */
  priorAdjustmentRemaining?: number;
  /* Line 28: the election to take the whole adjustment in 2025, or "none". */
  fullAdjustmentElection?: "none" | "de_minimis" | "eligible_acquisition";
  /* Line 29. */
  relatedPartyTransactions?: boolean;
  overallMethod?: OverallMethodChange;
  longTermContracts?: LongTermContractChange;
  inventories?: InventoryChange;
  costAllocation?: CostAllocation;
  depreciation?: DepreciationChange;
}

export interface AccountingMethodChangeFact {
  key: string;
  value: AccountingMethodChangeFactValue;
}

const CHANGE_CATEGORY = "other";
const CHANGE_PREFIX = "accounting_method_change.";

export function makeAccountingMethodChangeFactKey(changeSlug: string): string {
  return `${CHANGE_PREFIX}${changeSlug}`;
}

export function isAccountingMethodChangeFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === CHANGE_PREFIX && parts[1] !== "";
}

const isBoolean = (value: unknown) => typeof value === "boolean";
const isNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const isOptional = (value: unknown, check: (each: unknown) => boolean) =>
  value === undefined || check(value);

/* The fields every change states; the rest the form asks only in some cases (federal/3115/answers.ts). */
function isChange(value: unknown): value is AccountingMethodChangeFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  return (
    typeof fields.activityKey === "string" &&
    isBoolean(fields.automatic) &&
    isBoolean(fields.correspondenceByFaxOrEmail) &&
    isBoolean(fields.ceasesTradeOrBusiness) &&
    isBoolean(fields.underExamination) &&
    ["yes", "no", "both"].includes(fields.auditProtection as string) &&
    isBoolean(fields.beforeAppealsOrCourt) &&
    isBoolean(fields.priorChangeWithinFiveYears) &&
    isBoolean(fields.pendingRequest) &&
    isBoolean(fields.proposedMethodInBooks) &&
    isBoolean(fields.requestsConference) &&
    isBoolean(fields.cutOffBasis) &&
    isOptional(fields.dcns, (each) => Array.isArray(each)) &&
    isOptional(fields.grossReceipts, (each) => Array.isArray(each) && each.every(isNumber)) &&
    isOptional(fields.userFee, isNumber) &&
    isOptional(fields.priorAdjustmentRemaining, isNumber)
  );
}

/* Each well-formed change, in the order recorded (the order of the Forms 3115); a malformed one is listed. */
export function readAccountingMethodChangeFacts(facts: ReadonlyArray<FactRow>): {
  changes: AccountingMethodChangeFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === CHANGE_CATEGORY && isAccountingMethodChangeFactKey(row.key),
  );
  return {
    changes: rows
      .filter((row) => isChange(row.value))
      .map((row) => ({ key: row.key, value: row.value as AccountingMethodChangeFactValue })),
    malformedKeys: rows.filter((row) => !isChange(row.value)).map((row) => row.key),
  };
}
