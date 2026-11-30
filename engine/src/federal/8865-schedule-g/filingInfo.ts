import type {
  ForeignPartnershipFactValue,
  ForeignPartnershipScheduleGFactValue,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { PartIITotals, PropertyLines, StatementLine } from "./lines.js";

/* The computed lines of one Schedule G whose answers are complete. */
export interface ScheduleGLines {
  answers: ForeignPartnershipScheduleGFactValue;
  /* Every property, in the order of the lines (descending fair market value). */
  lines: PropertyLines[];
  /* Line 4a, with more than four properties. */
  statement?: StatementLine;
  totals: PartIITotals;
  filingYear: { contributionYear: boolean; annualReporting: boolean };
  partVI: string[];
}

/* One printed Schedule G: one partnership. */
export interface ScheduleGCopy {
  slug: string;
  /* The partnership's Form 8865 fact: the header. */
  partnership: ForeignPartnershipFactValue;
  /* The Schedule G fact's key, foreign_partnership.<slug>.schedule_g. */
  factKey: string;
  /* Undefined while the fact is absent or lacks an answer (a missing input): the lines are blank. */
  schedule?: ScheduleGLines;
  /* Why every line but the header is unsupported. */
  gap?: string;
}

export interface Form8865ScheduleGFilingInfo extends BaseFilingInfo {
  /* One copy for each partnership that needs the schedule; set only when the form files. */
  form8865ScheduleGCopies?: ScheduleGCopy[];
  /* Which partnership this copy is for (renderCopies sets it); absent means the first. */
  form8865ScheduleGCopyIndex?: number;
  /* The decision files the form, but no partnership needs it: every field is unsupported. */
  form8865ScheduleGGap?: string;
}
