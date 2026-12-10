import type { ForeignPartnershipFactValue, PartnerK1Share } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/*
 * Whose K-1 a copy is: the filer's own (items C and D1 from the return), or
 * another partner's, as Schedule A-1 or A-2 names them.
 */
export type ScheduleK1Partner =
  | { kind: "filer"; owner?: "taxpayer" | "spouse" }
  | { kind: "other"; name: string; address: string; identificationNumber?: string };

/* One printed Schedule K-1 (Form 8865): one partner of one partnership. */
export interface ScheduleK1Copy {
  slug: string;
  /* The partnership's Form 8865 fact: Part I. */
  partnership: ForeignPartnershipFactValue;
  partner: ScheduleK1Partner;
  /* The K-1's items and boxes; undefined while its fact waits (a missing input), and the lines are blank. */
  k1?: PartnerK1Share;
  /* The fact this copy waits on. */
  waitsOn?: string;
}

export interface Form8865ScheduleK1FilingInfo extends BaseFilingInfo {
  /* One copy for each K-1 the filer completes; set only when the form files. */
  form8865ScheduleK1Copies?: ScheduleK1Copy[];
  /* Which K-1 this copy is (renderCopies sets it); absent means the first. */
  form8865ScheduleK1CopyIndex?: number;
  /* The decision files the form, but no partnership asks for a K-1: every field is unsupported. */
  form8865ScheduleK1Gap?: string;
}
