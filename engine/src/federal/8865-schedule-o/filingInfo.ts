import type {
  ForeignPartnershipFactValue,
  ForeignPartnershipTransferAnswers,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/* One Schedule O: one foreign partnership whose filer is a Category 3 filer, and its transfers. */
export interface ScheduleOCopy {
  /* The partnership's own fact: the header and lines 1a and 1b. */
  partnershipKey: string;
  partnership: ForeignPartnershipFactValue;
  /* foreign_partnership.<slug>.schedule_o. */
  transferKey: string;
  /* Absent: the fact is not recorded, and the content waits for it. */
  answers?: ForeignPartnershipTransferAnswers;
  /* The answers the schedule lacks: the content waits while any is. */
  missing: string[];
}

export interface Form8865ScheduleOFilingInfo extends BaseFilingInfo {
  /* One copy per partnership whose filer completes Schedule O (spec.ts copies); set only when the form files. */
  form8865ScheduleOCopies?: ScheduleOCopy[];
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form8865ScheduleOCopyIndex?: number;
  /* Why every field is unsupported: the decision files the schedule, but no partnership has a Category 3 filer. */
  form8865ScheduleOGap?: string;
  /* Why Form 1040 line 9 is unsupported: a foreign loss the engine cannot allocate leaves column (g) unknown. */
  form8865ScheduleOIncomeGap?: string;
  /* Form 1040 line 9 waits: a column (g) gain names no recorded Form 4797 or Form 8949 fact (resolveInfo.ts). */
  form8865ScheduleOGainWaits?: boolean;
}
