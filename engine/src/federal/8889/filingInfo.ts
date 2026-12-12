import type { HsaCoverageType, HsaOwner, LastMonthRuleFailure } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8853FilingInfo } from "../8853/filingInfo.js";

/* One person's Form 8889 answers: the taxpayer's, or the spouse's own HSA on a joint return. */
export interface HsaHolder {
  owner: HsaOwner;
  /** Line 1. */
  coverageType?: HsaCoverageType;
  /** Line 3: months with HDHP coverage on the 1st (eligibleMonthsOf takes Medicare and dependency out). */
  coverageMonths?: number;
  /** Line 3: of those, the family months, when the coverage changed (absent: all of line 1's type). */
  familyCoverageMonths?: number;
  /** Line 3: eligible on December 1 and uses the last-month rule (asked with fewer than 12 months). */
  eligibleOnDecember1?: boolean;
  /** Line 3: the coverage on December 1, asked when the coverage changed and line 1 is family. */
  decemberCoverageType?: HsaCoverageType;
  /** Line 3: of the coverage months, those enrolled in Medicare (asked at 65 or older). */
  medicareMonths?: number;
  /** Line 3: someone can claim the person as a dependent (the Form 1040 line 12a answers). */
  claimableAsDependent?: boolean;
  /** Line 3 waits: a sign that someone could claim the person, and no answer (claimable-1). */
  claimableQuestion?: Record<string, undefined>;
  /** Line 2: contributions made outside payroll. */
  ownContributions?: number;
  /** Line 9: W-2 box 12 code W of the person's W-2s, cents kept. */
  employerContributions?: number;
  /** Line 9, the Employer Contribution Worksheet line 2: 2024 contributions in that code W. */
  employerPriorYear?: number;
  /** Line 9, worksheet line 4: 2025 contributions the employer made in 2026. */
  employerNextYear?: number;
  /** Excess employer contributions: W-2 box 1 already holds them (else they are other income). */
  excessEmployerInWages?: boolean;
  /** Form 1099-SA box 2 of the person's HSAs (earnings on excess contributions), cents kept. */
  excessEarnings?: number;
  /** Line 9: why it cannot be figured (a W-2 on a joint return that names neither spouse). */
  employerGap?: string;
  /** Line 10. */
  fundingDistribution?: number;
  /** Line 14a: 1099-SA box 1 of the person's HSAs, cents kept; undefined with none. */
  distributionsTotal?: number;
  /** Line 14b. */
  rolledOverOrExcessWithdrawn?: number;
  /** Line 15: every distribution paid qualified medical expenses. */
  distributionsAllQualified?: boolean;
  /** Line 15 when not all did: the part that did. */
  qualifiedMedicalExpensesPaid?: number;
  /** Lines 3 and 7: 55 or older at the end of 2025 (undefined without a date of birth). */
  age55?: boolean;
  /** Line 18: 55 or older at the end of 2024. */
  age55In2024?: boolean;
  /** Line 17a: when the person turns 65 (undefined without a date of birth). */
  age65?: "before_year" | "during_year" | "not_reached";
  /** Line 17a. */
  disabled?: boolean;
  /** Line 17b: the part of line 16 paid before the exception began. */
  taxableBeforeException?: number;
  /** Line 18. */
  lastMonthRuleFailure?: LastMonthRuleFailure;
  /** Line 18: the stated failure cannot be read. */
  lastMonthRuleFailureGap?: string;
  /** Line 19. */
  fundingDistributionFailure?: number;
}

export interface Form8889FilingInfo
  extends
    BaseFilingInfo,
    Pick<
      Form8853FilingInfo,
      "form8853Lines" | "form8853Expected" | "form8853ArcherSpouseSelfOnly"
    > {
  /** One holder for each Form 8889, the taxpayer first; empty when none files. */
  hsaHolders?: HsaHolder[];
  /** Line 6: the percent of the family limit allocated to the taxpayer. */
  hsaFamilyLimitShare?: number;
  /** The copy being evaluated (spec.ts copies); undefined is the first. */
  form8889CopyIndex?: number;
  /** W-2 box 12 code W of every W-2 on the return, cents kept (Schedule CA reads it). */
  hsaEmployerContributions?: number;
}
