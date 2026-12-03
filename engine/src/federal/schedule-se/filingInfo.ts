import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleSELines } from "./printedLines.js";

/* A business's or farm's part of its owner's line 13 (activityShares.ts); neither while a gross income waits. */
export interface ActivityShare {
  /* The business or farm fact key. */
  key: string;
  /* The part, 0 to 1. */
  share?: number;
  /* Why the part cannot be figured. */
  gap?: string;
}

/* One person's Schedule SE: the taxpayer's, or on a joint return the spouse's own. */
export interface SelfEmployedPerson {
  owner: "taxpayer" | "spouse";
  /* Whether the facts make this person file; undefined while they do not settle it. */
  files?: boolean;
  /* Every line of this person's Schedule SE but the header. */
  lines: ScheduleSELines;
  /* The person's Schedule C net profit (line 31), summed over their businesses but a statutory employee's. */
  scheduleCNetProfit?: number;
  /* The person has a business whose line 31 is still blank. */
  scheduleCNetProfitWaits: boolean;
  /* The person's Schedule F line 34, summed over their farms; undefined with no farm or while one waits. */
  farmNetProfit?: number;
  /* A farm's line 34 is a case the engine does not handle. */
  farmNetProfitGap?: string;
  /* A farm's line 34 still waits. */
  farmNetProfitWaits: boolean;
  /* Line 3 from facts; undefined with no self-employment or while a part waits. */
  line3?: number;
  /* Line 6 from facts; 0 when Part I stops at line 4c, undefined while a part waits. */
  line6?: number;
  /* The part of line 13 each business or farm on lines 1a and 2 carries, for QBI. */
  activityShares: ActivityShare[];
}

/*
 * One Schedule SE for each person with self-employment (spec.ts copies): the
 * taxpayer's slots stay at the top for the forms that read the taxpayer's
 * own amounts.
 */
export interface ScheduleSEFilingInfo extends BaseFilingInfo {
  /* The taxpayer first, then on a joint return the spouse with self-employment. */
  scheduleSEPeople?: SelfEmployedPerson[];
  /* The copy being evaluated (spec.ts copies); undefined is the first. */
  scheduleSECopyIndex?: number;
  /* The taxpayer's Schedule C net profit (line 31), summed over their businesses but a statutory employee's. */
  scheduleCNetProfit?: number;
  /* The taxpayer has a business whose line 31 is still blank. */
  scheduleCNetProfitWaits?: boolean;
  /* The taxpayer's Schedule F line 34, summed over their farms; undefined with no farm or while one waits. */
  farmNetProfit?: number;
  /* The taxpayer's line 1a cannot be figured: a farm's line 34 is a case the engine does not handle. */
  farmNetProfitGap?: string;
  /* A taxpayer's farm whose line 34 still waits. */
  farmNetProfitWaits?: boolean;
}
