import type {
  CaTribalDesignee,
  CaTribalIncomeType,
  CaTribalPerson,
  CaTribalProperty,
  CaTribalResidence,
} from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { TribalExemptAmounts } from "./lines.js";

/* One line 4 row that prints: an exempt amount, its parts as stated. */
export interface Form3504Row {
  source: string;
  workAddress?: string;
  type: CaTribalIncomeType;
  /* Column (c)'s words; undefined while an "other" row has none. */
  incomeType?: string;
  /* The amount as stated, with cents. */
  amount: number;
  /* A per capita row's whole federal amount, when only part of it qualifies. */
  federalAmount?: number;
}

/* One FTB 3504: one member's certification. A part is undefined while it waits. */
export interface Form3504Copy {
  person: CaTribalPerson;
  tribeName?: string;
  enrollmentNumber?: string;
  residences: CaTribalResidence[];
  designee?: CaTribalDesignee;
  /* Line 4: the exempt rows only (a per capita row of a member outside their tribe's country is not). */
  rows: Form3504Row[];
  properties: CaTribalProperty[];
}

/*
 * Schedule CA (540) and (540NR) read the exempt amounts: "figured" when every
 * member's line 4 is complete, "waits" while a row is missing or malformed.
 */
export type TribalExemptIncome =
  { kind: "figured"; amounts: TribalExemptAmounts } | { kind: "waits" };

export interface Form3504FilingInfo extends BaseFilingInfo {
  /* One copy per member, the taxpayer first; undefined when the form does not file. */
  form3504Copies?: Form3504Copy[];
  /* The copy a render prints (state/ca/index.ts). */
  form3504CopyIndex?: number;
  /* The amounts Schedule CA takes off; undefined when the form does not file. */
  tribalExemptIncome?: TribalExemptIncome;
}
