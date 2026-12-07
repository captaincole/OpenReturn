import type { ForeignCorporationTransactionsFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471Copy } from "../5471/corporations.js";
import type { ScheduleMRate } from "./averageRate.js";
import type { ScheduleMLines } from "./lines.js";

/* One Schedule M: the Form 5471 copy it is attached to, and its answers when stated. */
export interface Form5471ScheduleMCopy {
  /* The Schedule M fact's key: foreign_corporation.<slug>.schedule_m. */
  key: string;
  corporation: Form5471Copy;
  transactions: ForeignCorporationTransactionsFactValue | undefined;
  /* Set when the CFC owns an FDE/FB or foreign partnership whose Schedule M / K-1 / K-3 amounts must be folded into Form 5471 Schedule M (5471-schedule-m-F7). */
  passThroughGap?: string;
  /* Precomputed average exchange rate for this copy's tax year. */
  rate: ScheduleMRate;
  /* Precomputed line amounts (translated when rate.ok and no passThroughGap, else un-translated for presence checks). */
  lines: ScheduleMLines | undefined;
}

export interface Form5471ScheduleMFilingInfo extends BaseFilingInfo {
  /* Every Schedule M the return files, in the order of the Forms 5471; undefined with no foreign corporation fact. */
  form5471ScheduleM?: Form5471ScheduleMCopy[];
  /* The copy being printed: an index into form5471ScheduleM (the first when absent). */
  form5471ScheduleMCopyIndex?: number;
}
