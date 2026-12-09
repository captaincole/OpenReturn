import type { BaseFilingInfo } from "../../../filingInfo.js";

/* A line the engine does not figure, with the reason. */
export interface Gap4197 {
  gap: string;
}

/* An amount, a gap, or undefined while an answer waits. */
export type Figure4197 = number | Gap4197 | undefined;

/* One Part I row. A column the row's code does not use is absent (blank). */
export interface PartIRow {
  /* Column (a): a code of the chart. */
  code: string;
  /* Column (b), CBIS only: blank when no deduction applies. */
  deductions?: Figure4197;
  /* Column (c), CBIS only. */
  creditsGenerated?: Figure4197;
  /* Column (d), CBIS only. */
  creditsClaimedUsed?: Figure4197;
  /* Column (d) adds FTB 3821's own line 5a, which the binding reads (3821/creditUsed.ts). */
  claimedIsCannabisEquity?: boolean;
  /* Column (e), an exclusion code only. */
  exclusion?: Figure4197;
}

/* Where Part II column (e) reads its claimed credit for an unlinked FTB 3821 or FTB 3820 K-1 row. */
export type PartIIClaimedSource =
  { kind: "3821"; formIndex: number } | { kind: "3820"; formIndex: number };

/* One Part II row: one pass-through entity conducting a commercial cannabis activity. */
export interface PartIIRow {
  code: string;
  deductionsFromPte?: number;
  deductionsClaimed?: Figure4197;
  creditsFromPte?: Figure4197;
  creditsClaimedUsed?: Figure4197;
  claimedFrom?: PartIIClaimedSource;
}

/*
 * FTB 4197 reads its rows here. The form changes no tax, so no other form
 * reads it.
 */
export interface Form4197FilingInfo extends BaseFilingInfo {
  /* Part I rows in the chart's order; undefined when the form does not file. */
  taxExpenditurePartI?: PartIRow[];
  /* Part II rows in the order the facts were recorded. */
  taxExpenditurePartII?: PartIIRow[];
  /* The copy being filled: copy n prints the items 5n to 5n + 4 of each part. */
  form4197CopyIndex?: number;
}
