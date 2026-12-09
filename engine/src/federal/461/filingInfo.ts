import type { BaseFilingInfo } from "../../filingInfo.js";
import type { K1Nonbusiness, NonbusinessColumn } from "./classify.js";

/* Lines of Part I that the engine cannot fill, with the reason. */
export interface Form461LineGaps {
  /* Schedule 1 line 4: Form 4797 files, and its line 18b is a gap. */
  line4?: string;
  /* Schedule 1 line 5: a K-1 the limits stopped, a continuation sheet, Form 4835. */
  line5?: string;
  /* Schedule 1 line 6: a farm's Schedule F line 34 is a case the engine does not handle. */
  line6?: string;
}

/* A trade or business with a loss on Form 461 Part I (businessLosses.ts). */
export interface BusinessLoss {
  /* Its fact key: a Schedule C business, a farm, a rental property, a K-1, or the line 8 answer. */
  key: string;
  /* The loss as Form 461 counts it, positive whole dollars; undefined for a rental (Schedule E line 22 has it). */
  loss?: number;
}

/* What Form 461's lines read besides other forms' lines; resolve461Info fills it. */
export interface Form461Figures {
  /* Line 15: $313,000, or $626,000 on a joint return. */
  threshold: number;
  /* The taxpayer's net capital gain or loss from business capital assets; 0 when none is stated. */
  businessCapitalGain: number;
  /* Line 8, signed; undefined when none is stated. */
  otherBusinessIncome?: number;
  /* Schedule E Part I columns not from a trade or business; undefined while an answer is missing. */
  nonbusinessColumns?: NonbusinessColumn[];
  /* The K-1 amounts on Schedule E not from a trade or business; undefined while a K-1 waits. */
  k1Nonbusiness?: K1Nonbusiness;
  /* The businesses with a loss on lines 2, 5, 6 and 8; undefined while one is not known. */
  businessLosses?: BusinessLoss[];
  /* True when Form 4797 files and may send a Schedule 1 line 4 amount (line 18b, waiting, passive limit, or gap). */
  form4797SendsLine4?: boolean;
  gaps: Form461LineGaps;
}

export interface Form461FilingInfo extends BaseFilingInfo {
  /* Undefined when Form 461 does not file. */
  form461?: Form461Figures;
}
