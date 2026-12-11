import type { ReturnPreparerFactValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { EarlyDistributionPart } from "./earlyRows.js";
import type { MsaRollover } from "./msaRollover.js";

export type EarlyDistributionOwner = "taxpayer" | "spouse";

export interface Form3805pFilingInfo extends BaseFilingInfo {
  /**
   * Part I, lines 1–4: the rows of the one person with early distributions
   * (codes 1, S, 5 and J), or why the lines wait or are a gap. Undefined when
   * no one has one.
   */
  earlyDistributionPart?: EarlyDistributionPart;
  /**
   * Whose early distributions line 1 holds: the form is per person
   * (ca-3805p-inst-2025::sec::b-who-must-file::b03). Undefined when there are
   * none, or when both spouses have one (two forms are needed).
   */
  earlyDistributionOwner?: EarlyDistributionOwner;
  /** Each person with an early distribution: two need two forms, which the engine does not print. */
  earlyDistributionOwners?: EarlyDistributionOwner[];
  /**
   * Part II: each person who stated an amount in California income from a
   * Coverdell ESA, a QTP or an ABLE account (CA_EDUCATION_ABLE_DISTRIBUTION_KEYS).
   * Empty when no one did.
   */
  educationAbleOwners?: EarlyDistributionOwner[];
  /** Part III: the Archer MSA rollover in federal Form 8853 line 6b (msaRollover.ts); undefined with none. */
  msaRollover?: MsaRollover;
  /** The stated paid preparer (return_preparer.paid_preparer); the signature area reads it when the form is filed by itself. */
  paidPreparer?: ReturnPreparerFactValue;
}
