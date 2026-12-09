import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form461FilingInfo } from "../461/filingInfo.js";
import type { BoycottCreditReduction } from "../5713-schedule-c/family.js";
import type { Form8949FilingInfo } from "../8949/filingInfo.js";
import type { Form8978FilingInfo } from "../8978/filingInfo.js";
import type { Section962Info } from "../section962Tax.js";
import type { Value } from "./lines.js";
import type { ForeignTaxSource } from "./sources.js";

/* The categories the engine figures a Form 1116 for. */
export type Form1116Category = "passive" | "general";

export interface Form1116CategoryInfo {
  category: Form1116Category;
  sources: ForeignTaxSource[];
  /* Line 10: the stated carryover or Schedule B gap; undefined while the answer is missing. */
  carryover: Value;
}

export interface ForeignTaxInfo {
  sources: ForeignTaxSource[];
  /* The election applies: Schedule 3 line 1 is the credit with no Form 1116. */
  election: boolean;
  /*
   * The election's taxes on excluded territory income, which Form 1116 line 12
   * would take off (creditable.ts excludedIncomeTax); undefined with none.
   */
  taxOnExcludedIncome?: number;
  /*
   * The creditability answers still missing (creditable.ts): Form 1116 lists
   * them when it files, Schedule 3 when the election applies. taxesWaiting is true while any is.
   */
  creditabilityMissing?: string[];
  /* One Form 1116 for each category, passive first; empty when the form does not file. */
  categories: Form1116CategoryInfo[];
  /* Part II box (k) instead of (j). */
  claimAccrued: boolean;
  /*
   * Decision `decisions.foreign_tax_credit.elect_adjustment_exception`: false
   * opts out of the optional adjustment exception and completes the Worksheet
   * for Line 18 (irs-1116-inst-2025::sec::individuals-who-completed-a-qualified-dividends::b01).
   * Absent or true: take the exception when eligible.
   */
  electAdjustmentException?: boolean;
  /* Why the engine cannot figure any Form 1116 (a category it does not do, no source). */
  formGap?: string;
  /* Why a K-1's foreign taxes cannot be read (sources.ts k1ForeignTax): Schedule 3 line 1 and Form 1116 are gaps. */
  k1Gap?: string;
  /* Why a foreign-currency 1099-INT or 1099-DIV fact cannot be converted (incomeInDollars.ts): the same lines are gaps. */
  currencyGap?: string;
  /*
   * A K-1 with foreign taxes waits on an answer, a foreign-currency 1099-INT
   * or 1099-DIV fact waits for its exchange rate, or a creditability answer is
   * missing: Schedule 3 line 1 and Form 1116 wait too.
   */
  taxesWaiting?: boolean;
  /* Why line 12 cannot be figured (excluded income: Form 2555, Form 4563, Puerto Rico). */
  line12Gap?: string;
  /* Why line 16 cannot be figured (a loss account from an earlier year); Form 461 is read in copies.ts. */
  line16Gap?: string;
  /* Why line 22 cannot be figured (Form 5471: an excess limitation account). */
  line22Gap?: string;
  /* Why line 34 cannot be figured (a boycott agreement, Form 5713): line 34, line 35 and Schedule 3 line 1 are gaps. */
  boycottGap?: string;
  /* The answers the boycott reduction waits for, while boycottGap names them. */
  boycottWaitingFor?: string[];
  /*
   * A boycott agreement with Schedule A or B (Form 5713) complete: the factor
   * reduces line 34, or the attributable taxes reduce each category's line 12
   * (federal/5713-schedule-c/family.ts). Absent with no agreement, or with boycottGap.
   */
  boycottReduction?: BoycottCreditReduction;
  /* Line h: the country of residence; undefined with no home address. */
  residentOf?: string;
}

/*
 * Form 461's slots: line 16 reads its line 16 (copies.ts). Form 8978's: line
 * 20 is lower by a negative line 14, and so is Form 6251 line 10, which reads
 * these slots too. Line 20 leaves out the tax of a section 962 election, which
 * reads Forms 5471, 8992, 1118 and 8993 (section962Tax.ts). Line 3e reads
 * each sale on Form 8949 (returnAmounts.ts).
 */
export interface Form1116FilingInfo
  extends
    BaseFilingInfo,
    Pick<Form461FilingInfo, "form461">,
    Pick<Form8949FilingInfo, "form8949Copies">,
    Pick<Form8978FilingInfo, "form8978">,
    Omit<Section962Info, keyof BaseFilingInfo> {
  foreignTax?: ForeignTaxInfo;
  /* The copy being rendered; 0 (the summary copy) when absent. */
  form1116CopyIndex?: number;
  /* Read from Form 1040's and Schedule C's resolvers (same slots, declared here to keep imports one-way). */
  useItemizedDeductions?: boolean;
  form4972Tax?: number;
  businesses?: ReadonlyArray<unknown>;
}
