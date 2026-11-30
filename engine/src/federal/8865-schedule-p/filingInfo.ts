import type { ForeignPartnershipFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { SchedulePPrinted } from "./lines.js";

/* One printed Schedule P: one foreign partnership whose filer is a Category 4 filer. */
export interface Form8865SchedulePCopy {
  /* The partnership's fact key and slug. */
  key: string;
  slug: string;
  /* The header comes from it: name, EIN, reference ID, and whose interest it is. */
  partnership: ForeignPartnershipFactValue;
  /* The rows as they print; undefined while the Schedule P fact is not recorded (a pending input). */
  printed?: SchedulePPrinted;
}

/* A Schedule P fact that cannot print: every field is unsupported with the reason. */
export interface Form8865SchedulePGapCopy {
  key: string;
  gap: string;
}

export interface Form8865SchedulePFilingInfo extends BaseFilingInfo {
  /* One copy for each partnership that files a Schedule P; set only when the form files. */
  form8865SchedulePCopies?: Array<Form8865SchedulePCopy | Form8865SchedulePGapCopy>;
  /* Which partnership this copy is for (renderCopies sets it); absent means the first. */
  form8865SchedulePCopyIndex?: number;
  /* Why every field is unsupported: the decision files the form, but no partnership has a Category 4 filer. */
  form8865SchedulePGap?: string;
}
