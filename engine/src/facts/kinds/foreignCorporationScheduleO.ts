/*
 * Separate Schedule O (Form 5471): the organization or reorganization of a
 * foreign corporation and the acquisitions and dispositions of its stock.
 * One fact per corporation, attached to its foreign_corporation.<slug> fact:
 * foreign_corporation.<slug>.schedule_o (makeForeignCorporationPartFactKey).
 * "Every U.S. citizen or resident described in Category 2 must complete
 * Part I. Every U.S. person described in Category 3 must complete Part II"
 * (irs-5471-inst-2025::sec::schedule-o::b01). The corporation's identity
 * stays on its main fact; every answer here is the filer's statement.
 * Dates are YYYY-MM-DD. An amount is in U.S. dollars unless its row names a
 * currency; the engine converts it at the rate of the row's date.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

export const SCHEDULE_O_PART = "schedule_o";

/* A person the schedule names. "filer": the person filing Form 5471, with the name, home address and SSN of the return. */
export type ScheduleOPerson =
  | "filer"
  | {
      name: string;
      address: string;
      /* An individual's SSN, or an entity's EIN; Section B asks an SSN. */
      identifyingNumber: string;
    };

/* Part I: one shareholder whose acquisition a Category 2 officer or director reports (::part-i-2::b01). */
export interface ScheduleOOfficerReport {
  shareholder: ScheduleOPerson;
  /* Column (d): the date the shareholder first held 10% or more. */
  originalAcquisitionDate?: string;
  /* Column (e): the date the shareholder acquired an additional 10% or more. */
  additionalAcquisitionDate?: string;
}

/* Part II, Section A: one shareholder filing this schedule, and the latest U.S. income tax return it filed. */
export interface ScheduleOShareholderFiling {
  shareholder: ScheduleOPerson;
  /* Column (b)(1): the form number, "1040". */
  latestReturnForm: string;
  /* Column (b)(2). */
  latestReturnFiledOn: string;
  /* Column (b)(3): true prints "e-filed" (::part-ii-2::b01); else the service center. */
  latestReturnEFiled: boolean;
  latestReturnServiceCenter?: string;
  /* Column (c): the last information return under section 6046 for this corporation, if any. */
  lastSection6046ReturnOn?: string;
}

/* Part II, Section B: a U.S. person who is an officer or director of the corporation. */
export interface ScheduleOOfficerOrDirector {
  person: ScheduleOPerson;
  officer?: boolean;
  director?: boolean;
}

/* The share counts of column (e): directly, indirectly (section 958(a)(2)) and constructively (section 958(b)). */
export interface ScheduleOShares {
  direct?: number;
  indirect?: number;
  constructive?: number;
}

/* Part II, Section C: one acquisition, one line per transaction (::section-c-acquisition-of-stock::b01). */
export interface ScheduleOStockAcquisition {
  shareholder: ScheduleOPerson;
  stockClass: string;
  date: string;
  /* Column (d): "purchase", "gift", "bequest", "trade". */
  method: string;
  shares: ScheduleOShares;
  /* Column (f): the amount paid or the value given; 0 for a gift or a bequest. */
  amountPaid: number;
  /* ISO 4217 code of amountPaid; absent: U.S. dollars. */
  currency?: string;
  /* Column (g): the name and address of the person the shares came from. */
  acquiredFrom: string;
}

/* Part II, Section D: one disposition, whole or in part (::section-d-disposition-of-stock::b01). */
export interface ScheduleOStockDisposition {
  shareholder: ScheduleOPerson;
  stockClass: string;
  date: string;
  /* Column (d): "sale", "bequest", "gift", "trade". */
  method: string;
  shares: ScheduleOShares;
  /* Column (f): the amount received; 0 for a gift. */
  amountReceived: number;
  currency?: string;
  /* Column (g): the name and address of the person who received the stock. */
  disposedTo: string;
}

/* Part II, Section E: one transfer to the corporation in its organization or reorganization. */
export interface ScheduleOTransfer {
  /* Column (a): the transferor's name and address. */
  transferor: string;
  /* Column (b), if any. */
  transferorIdentifyingNumber?: string;
  date: string;
  /* Column (d)(1) and (d)(2). */
  assetsDescription: string;
  fairMarketValue: number;
  /* Column (d)(3): only when the transferor was a U.S. person; always U.S. dollars. */
  adjustedBasis?: number;
  /* ISO 4217 code of fairMarketValue; absent: U.S. dollars. */
  currency?: string;
  /* Column (e): the assets the corporation transferred, or the notes or securities it issued. */
  consideration: string;
}

export interface ForeignCorporationScheduleOValue {
  /* Part I (Category 2). */
  officerReports?: ScheduleOOfficerReport[];
  /* Part II (Category 3): each section is stated, an empty list when nothing applies. */
  shareholdersFiling?: ScheduleOShareholderFiling[];
  officersAndDirectors?: ScheduleOOfficerOrDirector[];
  acquisitions?: ScheduleOStockAcquisition[];
  dispositions?: ScheduleOStockDisposition[];
  transfers?: ScheduleOTransfer[];
  /*
   * Section F item (b): the dates of the corporation's reorganizations while
   * any U.S. person held 10% or more of its stock. The engine picks the date
   * to print (federal/5471-schedule-o/lines.ts). Absent: none.
   */
  reorganizationDates?: string[];
  /*
   * Part II Note: true when the return is required because one or more
   * shareholders became U.S. persons (requires an attached list of names and
   * dates; irs-5471-scho-face-2025::sec::face-part-ii::b01).
   */
  becameUsPerson?: boolean;
  /*
   * Section F item (a): true when the foreign corporation or a predecessor
   * U.S. corporation filed (or joined in) a U.S. income tax return for any of
   * the last 3 years (requires an attached statement; ::face-part-ii::b03).
   */
  filedUsReturnLast3Years?: boolean;
  /*
   * Section F item (c): true when the foreign corporation is a member of a
   * group constituting a chain of ownership (requires an attached chart;
   * ::face-part-ii::b03).
   */
  memberOfOwnershipChain?: boolean;
}

export interface ForeignCorporationScheduleOFact {
  key: string;
  slug: string;
  value: ForeignCorporationScheduleOValue;
}

export function makeForeignCorporationScheduleOFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, SCHEDULE_O_PART);
}

/* Every corporation's Schedule O answers, in the order recorded. */
export function getForeignCorporationScheduleOFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationScheduleOFact[] {
  return getForeignCorporationPartFacts(facts, SCHEDULE_O_PART).map((fact) => ({
    ...fact,
    value: fact.value as ForeignCorporationScheduleOValue,
  }));
}
