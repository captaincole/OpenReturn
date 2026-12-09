/*
 * Schedule P (Form 8865): the acquisitions, dispositions and changes of the
 * filer's direct proportional interest in one foreign partnership that are
 * reportable events under section 6046A
 * (irs-8865-inst-2025::sec::acquisitions-dispositions-and::b01). One fact per
 * partnership, category foreign, key foreign_partnership.<slug>.schedule_p:
 * the slug of the partnership's fact (foreignPartnership.ts), which holds the
 * partnership's identity and the filer's category. No official document
 * carries these answers, so they are stated.
 *
 * Amounts: column (d), the basis, is the filer's own basis in U.S. dollars
 * (sections 705, 722 and 742). Column (c), the fair market value, is in U.S.
 * dollars unless the row names a currency; then Schedule P converts it at the
 * rate of the row's date. A gain or loss recognized on a disposition is
 * stated here only for Part IV: the sale itself reaches the return through its
 * own facts (a trade fact, a Schedule K-1, Form 4797), never through this fact.
 */

import { foreignPartnershipSlugOf, makeForeignPartnershipPartKey } from "./foreignPartnership.js";

type FactRow = { key: string; value: unknown; category: string };

/* A direct percentage interest that differs among capital, profits, losses and deductions. */
export interface InterestPercentages {
  capital: number;
  profits: number;
  losses: number;
  deductions: number;
}

/* One percentage (0 to 100) when the four are the same, else each of them. */
export type DirectPercent = number | InterestPercentages;

/* A person in column (a) of Part I or Part II. */
export interface ScheduleP6046APerson {
  name: string;
  address: string;
  identificationNumber?: string;
}

/* The columns (b) to (f) that every row of Parts I to III has. */
export interface ScheduleP6046AEvent {
  /* Column (b), "MM/DD/YYYY": for a series of transactions, the date the event was completed. */
  date: string;
  /* Column (c), measured on the date (Part III: immediately before the change). */
  fairMarketValue: number;
  /* The ISO 4217 code of column (c)'s amount; absent means U.S. dollars. */
  currency?: string;
  /* Column (d), in U.S. dollars. */
  basis: number;
  /* Columns (e) and (f): the direct interest before and immediately after. */
  percentBefore: DirectPercent;
  percentAfter: DirectPercent;
}

/* Part I: "the person from whom you acquired the interest" (part-i-5::b01); absent when there is no transferor. */
export interface SchedulePAcquisition extends ScheduleP6046AEvent {
  from?: ScheduleP6046APerson;
}

/* Part II. */
export interface SchedulePDisposition extends ScheduleP6046AEvent {
  /* Column (a): the person who acquired the interest; absent for a withdrawal or non-withdrawal proportional decrease. */
  to?: ScheduleP6046APerson;
  withdrawal?: boolean;
  /* A statement under Regulations section 1.751-1(a)(3) is required for the disposition (part-ii-5::b01). */
  section751Statement: boolean;
  /* The gain (positive) or loss (negative) recognized, in U.S. dollars; absent when none was recognized. */
  gainOrLoss?: number;
}

/* Part III. */
export interface SchedulePChange extends ScheduleP6046AEvent {
  /* Column (a): "the event that caused your interest in the partnership to change" (part-iii-4::b01). */
  description: string;
}

/* A detail the filer reports in Part IV for a row and column of Parts I to III. */
export interface SchedulePNote {
  part: "I" | "II" | "III";
  /* The row, 1 to 3; absent for the part as a whole. */
  row?: number;
  column?: "a" | "b" | "c" | "d" | "e" | "f";
  text: string;
}

export interface ForeignPartnershipSchedulePFactValue {
  acquisitions?: SchedulePAcquisition[];
  dispositions?: SchedulePDisposition[];
  changes?: SchedulePChange[];
  notes?: SchedulePNote[];
}

export const FOREIGN_PARTNERSHIP_SCHEDULE_P_PART = "schedule_p";

export function makeForeignPartnershipSchedulePKey(slug: string): string {
  return makeForeignPartnershipPartKey(slug, FOREIGN_PARTNERSHIP_SCHEDULE_P_PART);
}

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
const isNumber = (value: unknown): boolean => typeof value === "number" && Number.isFinite(value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isListOf = (value: unknown, isItem: (item: unknown) => boolean): boolean =>
  value === undefined || (Array.isArray(value) && value.every(isItem));

const PERCENT_PARTS = ["capital", "profits", "losses", "deductions"] as const;

function isPercent(value: unknown): boolean {
  if (isNumber(value)) return true;
  return isRecord(value) && PERCENT_PARTS.every((part) => isNumber(value[part]));
}

const isPerson = (value: unknown): boolean =>
  isRecord(value) && isText(value.name) && isText(value.address);

function isEvent(value: unknown): value is Record<string, unknown> {
  return (
    isRecord(value) &&
    isText(value.date) &&
    isNumber(value.fairMarketValue) &&
    isNumber(value.basis) &&
    isPercent(value.percentBefore) &&
    isPercent(value.percentAfter)
  );
}

/* Part I acquisition: transferor is optional (e.g., proportional increase crossing 10% or direct acquisition). */
const isAcquisition = (value: unknown): boolean =>
  isEvent(value) && (value.from === undefined || isPerson(value.from));

/* A disposition optionally names the person who acquired the interest (absent for withdrawals or proportional decreases). */
const isDisposition = (value: unknown): boolean =>
  isEvent(value) &&
  typeof value.section751Statement === "boolean" &&
  (value.to === undefined || isPerson(value.to));

const isChange = (value: unknown): boolean => isEvent(value) && isText(value.description);

const PARTS = ["I", "II", "III"];
const isNote = (value: unknown): boolean =>
  isRecord(value) && PARTS.includes(value.part as string) && isText(value.text);

export function isForeignPartnershipSchedulePValue(
  value: unknown,
): value is ForeignPartnershipSchedulePFactValue {
  return (
    isRecord(value) &&
    isListOf(value.acquisitions, isAcquisition) &&
    isListOf(value.dispositions, isDisposition) &&
    isListOf(value.changes, isChange) &&
    isListOf(value.notes, isNote)
  );
}

/* The Schedule P fact of one partnership: absent, well formed, or malformed. */
export type SchedulePFactLookup =
  | { found: false }
  | { found: true; value: ForeignPartnershipSchedulePFactValue }
  | { found: true; malformed: true };

export function foreignPartnershipSchedulePOf(
  facts: ReadonlyArray<FactRow>,
  slug: string,
): SchedulePFactLookup {
  const key = makeForeignPartnershipSchedulePKey(slug);
  const row = facts.find((fact) => fact.key === key);
  if (row === undefined) return { found: false };
  return isForeignPartnershipSchedulePValue(row.value)
    ? { found: true, value: row.value }
    : { found: true, malformed: true };
}

/* The slugs of every Schedule P fact, in the order recorded. */
export function schedulePSlugs(facts: ReadonlyArray<FactRow>): string[] {
  const slugOfSchedulePFact = (key: string): string | undefined => {
    const slug = foreignPartnershipSlugOf(key);
    return slug !== undefined && key === makeForeignPartnershipSchedulePKey(slug)
      ? slug
      : undefined;
  };
  return facts
    .map((fact) => slugOfSchedulePFact(fact.key))
    .filter((slug): slug is string => slug !== undefined);
}
