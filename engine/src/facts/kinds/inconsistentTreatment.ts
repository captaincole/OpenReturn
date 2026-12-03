/*
 * Form 8082 as a notice of inconsistent treatment: one fact for each
 * pass-through entity whose items the taxpayer reports differently from the
 * schedule the entity gave, or for an entity that gave no schedule or filed no
 * return. "You must complete and file a separate form for each pass-through
 * entity" (irs-8082-inst-2025::sec::how-many-forms-to-complete::b01).
 * Category k1.
 *
 * Every answer is stated: which items, how the taxpayer sees each, and why.
 * The engine does not judge the position. The fact names the K-1 fact of the
 * entity (`k1Key`) when the engine holds one, so the form reads the entity,
 * its EIN and the boxes from it. No document holds these answers.
 *
 * The K-1 fact is the boxes as printed. When no K-1 arrived by the due date,
 * the instructions say to report estimated amounts (lines-8-through-11-
 * inconsistent-treatment::b01): the K-1 fact then holds the estimates, and
 * `k1Status` says so. On a received K-1, an item that changes only a box's
 * amount gives the return that box at the owner's amount
 * (federal/passThrough/items.ts, k1sReportedDifferently); any other item
 * stops the K-1 on the return (federal/passThrough/routing.ts).
 */

import { datePartsOf, nineDigitsOf } from "./disclosureStatement.js";

type FactRow = { key: string; value: unknown; category: string };

/* Part I line 2: the kind of pass-through entity (irs-8082-face-2025::sec::face-part-i::b02). */
export const INCONSISTENT_ENTITY_TYPES = [
  "s_corporation",
  "estate",
  "trust",
  "remic",
  "bba_partnership",
] as const;
export type InconsistentEntityType = (typeof INCONSISTENT_ENTITY_TYPES)[number];

/*
 * What the entity gave: the schedule ("received"), no schedule by the due
 * date of the return ("not_received"), or no return at all
 * ("return_not_filed") (irs-8082-inst-2025::sec::who-must-file::b02).
 */
export const K1_STATUSES = ["received", "not_received", "return_not_filed"] as const;
export type K1Status = (typeof K1_STATUSES)[number];

/*
 * A schedule the entity did not give by the due date of the return
 * (part-iii-explanations::b01): "Schedule K-1 (Schedule K-3, Schedule Q,
 * and/or foreign trust statement) not received."
 */
export const NOT_RECEIVED_DOCUMENTS = [
  "schedule_k1",
  "schedule_k3",
  "schedule_q",
  "foreign_trust_statement",
] as const;
export type NotReceivedDocument = (typeof NOT_RECEIVED_DOCUMENTS)[number];

/* A box of the K-1, as K1Box names it ("1"; "13" with code "A"). */
export interface K1BoxRef {
  box: string;
  code?: string;
}

/* One Part II line: an item reported differently. */
export interface InconsistentItem {
  /* Column (a): the line number and description the schedule shows, or a complete description. */
  description: string;
  /* The K-1 box the item is; column (c) (or, with no K-1, column (d)) reads it. */
  k1Box?: K1BoxRef;
  /* Column (b): the amount was not properly reported. */
  amountWrong?: boolean;
  /* Column (b): another treatment was not properly reported ("a long-term capital loss ... should be an ordinary loss"). */
  treatmentWrong?: boolean;
  /* The schedule left the item out: both boxes, and 0 in column (c). */
  omitted?: boolean;
  /* Column (c), stated: only for an item that names no K-1 box. */
  amountShown?: number;
  /* Column (d): the amount the taxpayer reports as correct. */
  amountReported?: number;
  /* Part III: how the item should be treated and why (part-iii-explanations::b01). */
  explanation?: string;
}

export interface InconsistentTreatmentFactValue {
  /* The entity's K-1 fact ("k1.s_corporation.<id>"). Absent: the engine holds none (a REMIC's Schedule Q). */
  k1Key?: string;
  /* Line 2, when the K-1 does not say it (no K-1, or a trust K-1 that does not say estate or trust). */
  entityType?: InconsistentEntityType;
  k1Status: K1Status;
  /* Line 3, when no K-1 is named: 9 digits. */
  entityEin?: string;
  /* Line 4: name, address and ZIP code; a line break ("\n") starts a new line. */
  entityNameAndAddress: string;
  /* Line 5: the service center where the entity filed; needed when the schedule was received. */
  irsCenter?: string;
  /* Line 6: the entity's tax year, YYYY-MM-DD. */
  entityTaxYearBegin: string;
  entityTaxYearEnd: string;
  /* Part II, in order: lines 8 to 11, then the lines of more copies. */
  items: InconsistentItem[];
  /* Part III for an item that is not a monetary amount ("the percentage shown as your ownership of capital"). */
  otherExplanations?: string[];
  /*
   * The partnership (or the REMIC, treated as one: section 860F(e)) has an
   * election out of the BBA rules in effect: no Form 8082 (who-may-not-file::b01, ::b03).
   */
  electedOutOfBba?: boolean;
  /*
   * The schedules not received by the due date, for Part III. Absent: the
   * entity's own schedule (Schedule Q for a REMIC, else Schedule K-1). Asked
   * for a trust with no K-1 named: a K-1 or a foreign trust statement.
   */
  documentsNotReceived?: NotReceivedDocument[];
  /*
   * A BBA partnership: the IRS has mailed it a notice of administrative
   * proceeding for this tax year, so no Form 8082 (who-may-not-file::b02).
   */
  noticeOfAdministrativeProceeding?: boolean;
  /*
   * A REMIC: it had no more than one residual interest holder at any one time
   * during the tax year, so no Form 8082 (who-may-not-file::b03).
   */
  singleResidualHolder?: boolean;
  /*
   * Asked when the return holds a Form 8986 from a BBA audit of this entity
   * and year: the notice reports an item that statement adjusts, which binds
   * the partner (general-instructions::b01).
   */
  reportsAuditedItem?: boolean;
}

/* The answers as recorded; an answer of the wrong type is left out. */
export interface ParsedInconsistentTreatment {
  k1Key?: string;
  entityType?: InconsistentEntityType;
  k1Status?: K1Status;
  entityEin?: string;
  entityNameAndAddress?: string;
  irsCenter?: string;
  entityTaxYearBegin?: string;
  entityTaxYearEnd?: string;
  items: Array<Partial<InconsistentItem>>;
  otherExplanations: string[];
  electedOutOfBba?: boolean;
  documentsNotReceived?: NotReceivedDocument[];
  noticeOfAdministrativeProceeding?: boolean;
  singleResidualHolder?: boolean;
  reportsAuditedItem?: boolean;
}

export interface InconsistentTreatmentFact {
  key: string;
  value: ParsedInconsistentTreatment;
  /* The answers the form needs that the fact does not hold (missingInconsistentAnswers). */
  missing: string[];
}

const INCONSISTENT_CATEGORY = "k1";
const INCONSISTENT_PREFIX = "inconsistent_treatment.";

export function makeInconsistentTreatmentFactKey(entitySlug: string): string {
  return `${INCONSISTENT_PREFIX}${entitySlug}`;
}

export function isInconsistentTreatmentFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === INCONSISTENT_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const numberOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

function oneOf<T extends string>(list: readonly T[], value: unknown): T | undefined {
  return list.find((entry) => entry === value);
}

function boxRefOf(value: unknown): K1BoxRef | undefined {
  if (!isRecord(value)) return undefined;
  const box = textOf(value.box);
  return box === undefined ? undefined : { box, code: textOf(value.code) };
}

function itemOf(row: unknown): Partial<InconsistentItem> {
  if (!isRecord(row)) return {};
  return {
    description: textOf(row.description),
    k1Box: boxRefOf(row.k1Box),
    amountWrong: flagOf(row.amountWrong),
    treatmentWrong: flagOf(row.treatmentWrong),
    omitted: flagOf(row.omitted),
    amountShown: numberOf(row.amountShown),
    amountReported: numberOf(row.amountReported),
    explanation: textOf(row.explanation),
  };
}

const textsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(textOf).filter((text) => text !== undefined) : [];

/* The schedules not received, each listed once; undefined unless every entry is one. */
function documentsOf(value: unknown): NotReceivedDocument[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const documents = value.map((entry) => oneOf(NOT_RECEIVED_DOCUMENTS, entry));
  if (documents.some((document) => document === undefined)) return undefined;
  return NOT_RECEIVED_DOCUMENTS.filter((document) => documents.includes(document));
}

function noticeOf(raw: unknown): ParsedInconsistentTreatment {
  if (!isRecord(raw)) return { items: [], otherExplanations: [] };
  return {
    k1Key: textOf(raw.k1Key),
    entityType: oneOf(INCONSISTENT_ENTITY_TYPES, raw.entityType),
    k1Status: oneOf(K1_STATUSES, raw.k1Status),
    entityEin: textOf(raw.entityEin),
    entityNameAndAddress: textOf(raw.entityNameAndAddress),
    irsCenter: textOf(raw.irsCenter),
    entityTaxYearBegin: textOf(raw.entityTaxYearBegin),
    entityTaxYearEnd: textOf(raw.entityTaxYearEnd),
    items: Array.isArray(raw.items) ? raw.items.map(itemOf) : [],
    otherExplanations: textsOf(raw.otherExplanations),
    electedOutOfBba: flagOf(raw.electedOutOfBba),
    documentsNotReceived: documentsOf(raw.documentsNotReceived),
    noticeOfAdministrativeProceeding: flagOf(raw.noticeOfAdministrativeProceeding),
    singleResidualHolder: flagOf(raw.singleResidualHolder),
    reportsAuditedItem: flagOf(raw.reportsAuditedItem),
  };
}

/* The entity's schedule arrived, so the boxes of the K-1 fact are the entity's amounts. */
export const scheduleReceived = (value: ParsedInconsistentTreatment): boolean =>
  value.k1Status === "received";

/*
 * Column (b) (lines-8-through-11-inconsistent-treatment::b02): "Amount of
 * item" and "Treatment of item". Both boxes for an item the schedule left
 * out, and for every item of an entity that gave no schedule or filed no
 * return.
 */
export function columnBBoxesOf(
  value: ParsedInconsistentTreatment,
  item: Partial<InconsistentItem>,
): { amount: boolean; treatment: boolean } {
  const both = item.omitted === true || !scheduleReceived(value);
  return {
    amount: both || item.amountWrong === true,
    treatment: both || item.treatmentWrong === true,
  };
}

/* "If you check only 'Treatment of item,' you don't need to complete columns (d) and (e)" (::b03). */
export function treatmentOnly(
  value: ParsedInconsistentTreatment,
  item: Partial<InconsistentItem>,
): boolean {
  const boxes = columnBBoxesOf(value, item);
  return boxes.treatment && !boxes.amount;
}

/* An item's answers that the form needs and the fact lacks. */
function missingItemAnswers(
  value: ParsedInconsistentTreatment,
  item: Partial<InconsistentItem>,
  index: number,
): string[] {
  const received = scheduleReceived(value);
  const boxes = columnBBoxesOf(value, item);
  const fromK1 = value.k1Key !== undefined;
  const needsShown = received && item.omitted !== true && !(fromK1 && item.k1Box);
  const needsReported = !treatmentOnly(value, item) && (received || !fromK1);
  const needed: Array<[string, boolean]> = [
    ["description", item.description !== undefined],
    // Column (b) needs a box: the amount, the treatment, or an omitted item.
    ["amountWrong", boxes.amount || boxes.treatment],
    ["k1Box", received || !fromK1 || item.k1Box !== undefined],
    ["amountShown", !needsShown || item.amountShown !== undefined],
    ["amountReported", !needsReported || item.amountReported !== undefined],
    ["explanation", !received || item.explanation !== undefined],
  ];
  return needed.filter(([, held]) => !held).map(([name]) => `items[${index}].${name}`);
}

/*
 * The answers a filed Form 8082 needs and the fact lacks: the entity's kind
 * when no K-1 says it, its EIN with no K-1, lines 4 and 6, line 5 when the
 * schedule arrived, at least one item or explanation, and each item's
 * answers. "Complete Parts I and II to the best of your knowledge" when no
 * schedule arrived (specific-instructions::b01): line 5 may stay blank then.
 */
export function missingInconsistentAnswers(value: ParsedInconsistentTreatment): string[] {
  const needed: Array<[string, boolean]> = [
    ["k1Status", value.k1Status !== undefined],
    ["entityType", value.k1Key !== undefined || value.entityType !== undefined],
    ["entityEin", value.k1Key !== undefined || nineDigitsOf(value.entityEin) !== undefined],
    ["entityNameAndAddress", value.entityNameAndAddress !== undefined],
    ["irsCenter", !scheduleReceived(value) || value.irsCenter !== undefined],
    ["entityTaxYearBegin", datePartsOf(value.entityTaxYearBegin) !== undefined],
    ["entityTaxYearEnd", datePartsOf(value.entityTaxYearEnd) !== undefined],
    ["items", value.items.length > 0 || value.otherExplanations.length > 0],
  ];
  return [
    ...needed.filter(([, held]) => !held).map(([name]) => name),
    ...value.items.flatMap((item, index) => missingItemAnswers(value, item, index)),
  ];
}

/* Every inconsistent treatment fact, in the order recorded: the order of the Forms 8082. */
export function getInconsistentTreatmentFacts(
  facts: ReadonlyArray<FactRow>,
): InconsistentTreatmentFact[] {
  return facts
    .filter(
      (row) => row.category === INCONSISTENT_CATEGORY && isInconsistentTreatmentFactKey(row.key),
    )
    .map((row) => {
      const value = noticeOf(row.value);
      return { key: row.key, value, missing: missingInconsistentAnswers(value) };
    });
}

/* One K-1 box the owner reports at another amount: column (d) in place of the box as printed. */
export interface K1BoxAsReported {
  box: string;
  code?: string;
  amount: number;
  /* The schedule left the item out: the K-1 prints no such box. */
  omitted: boolean;
}

/* What the notices of one received K-1 change on the return. */
export interface K1ReportedDifferently {
  /* The boxes the return takes at the owner's amount (passThrough/items.ts applies them). */
  amounts: K1BoxAsReported[];
  /* The Part II items the return cannot take from the notice: a change of treatment, no K-1 box, or no column (d) amount. */
  others: number;
}

/*
 * An item whose correct amount the return can take in place of the box: it
 * names a K-1 box, checks "Amount of item" and not "Treatment of item", and
 * states column (d) (lines-8-through-11-inconsistent-treatment::b02, ::b05).
 */
function boxAsReported(item: Partial<InconsistentItem>): K1BoxAsReported | undefined {
  const amountOnly = (item.amountWrong === true || item.omitted === true) && !item.treatmentWrong;
  if (!amountOnly || item.k1Box === undefined || item.amountReported === undefined) {
    return undefined;
  }
  const { box, code } = item.k1Box;
  return { box, code, amount: item.amountReported, omitted: item.omitted === true };
}

/*
 * The K-1s that a notice reports differently from a schedule that arrived,
 * by K-1 fact key. The return must use "the treatment or amounts you
 * determine are correct" (irs-8082-inst-2025::sec::part-ii-inconsistent-or-administrative::b01),
 * so an item that changes only a box's amount gives that box's amount as
 * reported; every other Part II item is counted. A notice with no Part II
 * line (only a Part III explanation, such as a capital percentage) changes
 * nothing on the return.
 */
export function k1sReportedDifferently(
  facts: ReadonlyArray<FactRow>,
): Map<string, K1ReportedDifferently> {
  const reported = new Map<string, K1ReportedDifferently>();
  for (const { value } of getInconsistentTreatmentFacts(facts)) {
    if (value.k1Key === undefined || !scheduleReceived(value) || value.items.length === 0) {
      continue;
    }
    const boxes = value.items.map(boxAsReported);
    const amounts = boxes.filter((box) => box !== undefined);
    const before = reported.get(value.k1Key) ?? { amounts: [], others: 0 };
    reported.set(value.k1Key, {
      amounts: [...before.amounts, ...amounts],
      others: before.others + boxes.length - amounts.length,
    });
  }
  return reported;
}
