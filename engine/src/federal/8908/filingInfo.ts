import type { BaseFilingInfo } from "../../filingInfo.js";
import type { HomeOnReturn } from "./figures.js";
import type { CertifierRow, CreditLine, CreditRowResult, Item } from "./lines.js";

/* Line 7 from the K-1s: whole dollars, or why the engine cannot place it. */
export type K1EnergyEfficientHomeCredits = { amount: number } | { gap: string };

export interface Form8908Figures {
  /* The claimed homes, in the order recorded: Parts II and III list them. */
  claimed: HomeOnReturn[];
  /* Items A to C; undefined with no home of the taxpayer's own (only line 7). */
  items?: Record<Item, boolean>;
  /* Lines 1a to 6b; undefined with no claimed home ("STOP") or while a home waits on its prevailing wage answer. */
  rows?: CreditRowResult[];
  /* Part II. */
  certifiers: CertifierRow[];
  /* Line 7: undefined with no K-1 credit of this kind. */
  k1Credits?: K1EnergyEfficientHomeCredits;
  /* Why a claimed home cannot take the credit (section 45L(f) overlap with Form 3468), or its Form 7220 gap. */
  gap?: string;
  /* Line 3b or 4b of a home whose Form 7220 does not file or names another form (form7220.ts). */
  rowGaps?: Partial<Record<CreditLine, string>>;
}

export interface Form8908FilingInfo extends BaseFilingInfo {
  /* Undefined while Form 8908 does not file. */
  form8908?: Form8908Figures;
}
