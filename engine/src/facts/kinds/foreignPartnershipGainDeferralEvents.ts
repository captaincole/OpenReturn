/*
 * Schedule H (Form 8865): the events of the year for section 721(c) property
 * under the gain deferral method. "Complete a separate Schedule H for each
 * partnership" (irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01),
 * so one fact per partnership, category foreign, key
 * foreign_partnership.<slug>.schedule_h: the slug of the partnership's fact
 * (foreignPartnership.ts), which holds the partnership's name, EIN, reference
 * ID, the owner of the interest and the gain deferral answers. This fact never
 * restates them.
 *
 * Each event names its property by the property's id on the same
 * partnership's Schedule G fact (foreign_partnership.<slug>.schedule_g,
 * foreignPartnershipScheduleG.ts). Column (a) prints the property's line
 * there, which Schedule G's order decides (descending value at contribution:
 * general-instructions-2::b01), so the line is never stated. Every amount is in U.S. dollars ("All amounts
 * must be stated in U.S. dollars", specific-instructions::b01): the remaining
 * built-in gain is a tax amount of the U.S. transferor. Dates are YYYY-MM-DD.
 * No official document carries these answers, so they are stated.
 *
 * The gain the filer recognizes on an acceleration event or a section 367
 * transfer is income of the filer, recorded where a sale of that property is
 * recorded (a Form 4797 or Form 8949 fact), never here: Schedule H only
 * reports it.
 */

import { isIsoDate } from "./depreciation.js";
import { makeForeignPartnershipPartKey } from "./foreignPartnership.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Part I: the kind of acceleration event (irs-8865-inst-2025::sec::part-i-3::b01
 * to ::b03). "full": 26 CFR 1.721(c)-4(b); "deemed": the transferor treats one
 * as having occurred (1.721(c)-4(b)(4)); the two partial kinds are 1.721(c)-5(d)(2)
 * (a regulatory allocation) and 1.721(c)-5(d)(3) (a distribution of other
 * property that adjusts the property's basis under section 734).
 */
export type AccelerationEventKind =
  "full" | "deemed" | "partial_regulatory_allocation" | "partial_section_734";

export interface AccelerationEvent {
  /* Column (a): the id of the property on the Schedule G fact; the engine prints its line there. */
  property: string;
  /* Column (b), without the citation: the engine adds it for a partial or deemed event. */
  description: string;
  date: string;
  kind: AccelerationEventKind;
  /*
   * The remaining built-in gain that would be allocated to the transferor if
   * the partnership sold the property for its value immediately before the
   * event (1.721(c)-4(c)(1); remaining built-in gain, 1.721(c)-1(b)(13)).
   */
  remainingBuiltInGain: number;
  /* partial_regulatory_allocation: the allocation that would have gone to the transferor (1.721(c)-5(d)(2)). */
  regulatoryAllocation?: number;
  /* partial_section_734: the positive basis adjustment to the property, and the transferor's section 731(a) gain. */
  section734Adjustment?: number;
  section731Gain?: number;
  /* The Form 4797 (business_property_sale.<slug>) or Form 8949 (account.<slug>.trades.<id>) fact reporting the recognized gain. */
  reportedOnSaleKey?: string;
}

/* Part II: the paragraph of 26 CFR 1.721(c)-5(b) that names the termination event. */
export type TerminationParagraph = "(b)(2)" | "(b)(3)" | "(b)(4)" | "(b)(5)" | "(b)(6)" | "(b)(7)";

export interface TerminationEvent {
  property: string;
  description: string;
  date: string;
  paragraph: TerminationParagraph;
}

/* Part III: the paragraph of 26 CFR 1.721(c)-5(c) that names the successor event. */
export type SuccessorParagraph = "(c)(2)" | "(c)(3)" | "(c)(4)" | "(c)(5)(i)" | "(c)(5)(ii)";

/* A successor partnership, a U.S. corporation, or a foreign transferee corporation. */
export interface GainDeferralCounterparty {
  name: string;
  address: string;
  /* "U.S. TIN (if any)". */
  usTin?: string;
}

export interface SuccessorEvent {
  property: string;
  description: string;
  date: string;
  paragraph: SuccessorParagraph;
  successor: GainDeferralCounterparty;
}

/* Part IV: one property's remaining built-in gain allocable to the transferor immediately before the disposition. */
export interface RetainedProperty {
  /* The id of the property on the Schedule G fact. */
  property: string;
  remainingBuiltInGain: number;
}

export interface PartialInterestDisposition {
  description: string;
  date: string;
  /* The interest was held through one or more partnerships (part-iv-2::b02). */
  indirect: boolean;
  /* Columns (c) and (d): percentages of the section 721(c) partnership, 0 to 100. */
  disposedPercent: number;
  retainedPercent: number;
  /* Every section 721(c) property of the partnership, for column (e) and its supporting schedule. */
  properties: RetainedProperty[];
}

export interface Section367Transfer {
  property: string;
  description: string;
  date: string;
  /* The transfer was through one or more partnerships (part-v-2::b03). */
  indirect: boolean;
  /* The remaining built-in gain allocable to the transferor in the property transferred, immediately before. */
  remainingBuiltInGain: number;
  /*
   * The percent of the property transferred that no U.S. person is treated as
   * transferring under section 367 (the share of foreign partners, 1.721(c)-5(e);
   * 30% in 26 CFR 1.721(c)-7(b)(5)). 0 to 100.
   */
  portionOutside367Percent: number;
  transferee: GainDeferralCounterparty;
  /* The Form 4797 (business_property_sale.<slug>) or Form 8949 (account.<slug>.trades.<id>) fact reporting the recognized gain. */
  reportedOnSaleKey?: string;
}

export interface ForeignPartnershipScheduleHFactValue {
  /* Header "Successor partnership": the partnership is a successor section 721(c) partnership (1.721(c)-5(c)). */
  successorPartnership?: boolean;
  /*
   * Header "Name of U.S. transferor": a partnership the filer reports for as the
   * U.S. transferor under 26 CFR 1.721(c)-6(c)(2) (who-must-file::b02). Absent:
   * the filer is the U.S. transferor.
   */
  treatedAsTransferor?: string;
  accelerationEvents?: AccelerationEvent[];
  terminationEvents?: TerminationEvent[];
  successorEvents?: SuccessorEvent[];
  partialInterestDispositions?: PartialInterestDisposition[];
  section367Transfers?: Section367Transfer[];
  /* Part VI: other information Regulations section 1.721(c)-6 requires (part-vi-2::b01), one entry per row. */
  supplementalInformation?: string[];
}

export const FOREIGN_PARTNERSHIP_SCHEDULE_H_PART = "schedule_h";

export function makeForeignPartnershipScheduleHKey(slug: string): string {
  return makeForeignPartnershipPartKey(slug, FOREIGN_PARTNERSHIP_SCHEDULE_H_PART);
}

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
const isNumber = (value: unknown): boolean => typeof value === "number" && Number.isFinite(value);
const isPercent = (value: unknown): boolean =>
  isNumber(value) && (value as number) >= 0 && (value as number) <= 100;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const ACCELERATION_KINDS: readonly string[] = [
  "full",
  "deemed",
  "partial_regulatory_allocation",
  "partial_section_734",
];
const TERMINATION_PARAGRAPHS: readonly string[] = [
  "(b)(2)",
  "(b)(3)",
  "(b)(4)",
  "(b)(5)",
  "(b)(6)",
  "(b)(7)",
];
const SUCCESSOR_PARAGRAPHS: readonly string[] = [
  "(c)(2)",
  "(c)(3)",
  "(c)(4)",
  "(c)(5)(i)",
  "(c)(5)(ii)",
];

/* The columns every row of Parts I, II, III and V shares. */
const isPropertyEvent = (row: Record<string, unknown>): boolean =>
  isText(row.property) && isText(row.description) && isIsoDate(row.date);

const isCounterparty = (value: unknown): boolean =>
  isRecord(value) && isText(value.name) && isText(value.address);

function isAcceleration(row: unknown): boolean {
  if (!isRecord(row) || !isPropertyEvent(row) || !isNumber(row.remainingBuiltInGain)) return false;
  if (row.reportedOnSaleKey !== undefined && !isText(row.reportedOnSaleKey)) return false;
  if (row.kind === "partial_regulatory_allocation") return isNumber(row.regulatoryAllocation);
  if (row.kind === "partial_section_734") return isNumber(row.section734Adjustment);
  return ACCELERATION_KINDS.includes(row.kind as string);
}

const isTermination = (row: unknown): boolean =>
  isRecord(row) && isPropertyEvent(row) && TERMINATION_PARAGRAPHS.includes(row.paragraph as string);

const isSuccessor = (row: unknown): boolean =>
  isRecord(row) &&
  isPropertyEvent(row) &&
  SUCCESSOR_PARAGRAPHS.includes(row.paragraph as string) &&
  isCounterparty(row.successor);

const isRetainedProperty = (row: unknown): boolean =>
  isRecord(row) && isText(row.property) && isNumber(row.remainingBuiltInGain);

const isDisposition = (row: unknown): boolean =>
  isRecord(row) &&
  isText(row.description) &&
  isIsoDate(row.date) &&
  typeof row.indirect === "boolean" &&
  isPercent(row.disposedPercent) &&
  isPercent(row.retainedPercent) &&
  Array.isArray(row.properties) &&
  row.properties.every(isRetainedProperty);

const isSection367 = (row: unknown): boolean =>
  isRecord(row) &&
  isPropertyEvent(row) &&
  typeof row.indirect === "boolean" &&
  isNumber(row.remainingBuiltInGain) &&
  isPercent(row.portionOutside367Percent) &&
  isCounterparty(row.transferee) &&
  (row.reportedOnSaleKey === undefined || isText(row.reportedOnSaleKey));

const listOf = (value: unknown, isRow: (row: unknown) => boolean): boolean =>
  value === undefined || (Array.isArray(value) && value.every(isRow));

export function isForeignPartnershipScheduleHValue(
  value: unknown,
): value is ForeignPartnershipScheduleHFactValue {
  return (
    isRecord(value) &&
    listOf(value.accelerationEvents, isAcceleration) &&
    listOf(value.terminationEvents, isTermination) &&
    listOf(value.successorEvents, isSuccessor) &&
    listOf(value.partialInterestDispositions, isDisposition) &&
    listOf(value.section367Transfers, isSection367) &&
    listOf(value.supplementalInformation, isText)
  );
}

/* The fact states at least one event of Parts I to V: a fact with none files no Schedule H. */
export function statesGainDeferralEvent(value: ForeignPartnershipScheduleHFactValue): boolean {
  const lists = [
    value.accelerationEvents,
    value.terminationEvents,
    value.successorEvents,
    value.partialInterestDispositions,
    value.section367Transfers,
  ];
  return lists.some((list) => (list ?? []).length > 0);
}

export interface ForeignPartnershipScheduleHFact {
  key: string;
  slug: string;
  value: ForeignPartnershipScheduleHFactValue;
}

const isScheduleHKey = (key: string): boolean => {
  const parts = key.split(".");
  return (
    parts.length === 3 &&
    parts[0] === "foreign_partnership" &&
    parts[1] !== "" &&
    parts[2] === FOREIGN_PARTNERSHIP_SCHEDULE_H_PART
  );
};

/* Every Schedule H fact, in the order recorded, and the keys of the malformed ones. */
export function readForeignPartnershipScheduleHFacts(facts: ReadonlyArray<FactRow>): {
  schedules: ForeignPartnershipScheduleHFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter((row) => isScheduleHKey(row.key));
  const wellFormed = rows.filter((row) => isForeignPartnershipScheduleHValue(row.value));
  return {
    schedules: wellFormed.map((row) => ({
      key: row.key,
      slug: row.key.split(".")[1] as string,
      value: row.value as ForeignPartnershipScheduleHFactValue,
    })),
    malformedKeys: rows.filter((row) => !wellFormed.includes(row)).map((row) => row.key),
  };
}
