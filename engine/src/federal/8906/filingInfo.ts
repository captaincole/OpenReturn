import type { BaseFilingInfo } from "../../filingInfo.js";

/* Line 4 from the K-1s: whole dollars, or why the engine cannot place it. */
export type K1DistilledSpiritsCredits = { amount: number } | { gap: string };

export interface Form8906Figures {
  /* The return has distilled spirits of its own business: lines 1 and 3 are figured (or have a gap). */
  ownCredit: boolean;
  /* Lines 1 and 3; undefined with no spirits of the taxpayer's own business, or with a gap. */
  line1?: number;
  line3?: number;
  /* Why lines 1 and 3 cannot be figured. */
  gap?: string;
  /* Line 4: undefined with no K-1 credit of this kind. */
  k1Credits?: K1DistilledSpiritsCredits;
}

export interface Form8906FilingInfo extends BaseFilingInfo {
  /* Undefined while Form 8906 does not file. */
  form8906?: Form8906Figures;
}
