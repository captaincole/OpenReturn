/*
 * The return's Forms 8858: one for each entity fact that this filer files
 * (the order recorded), and two for an entity formed or acquired and also
 * terminated or disposed of in the year. Each copy carries its entity, its
 * parts and its figured schedules.
 */

import type {
  AccountingPeriod,
  ForeignDisregardedEntityFact,
  ForeignDisregardedEntityFactValue,
} from "../../facts/index.js";
import { missingAnswers } from "./answers.js";
import type { BalanceSheetLines } from "./lines.js";
import {
  scheduleCFigures,
  scheduleFFigures,
  scheduleHFigures,
  scheduleJFigures,
  type ScheduleCFigures,
  type ScheduleHFigures,
  type ScheduleJFigures,
} from "./schedules.js";
import {
  accountingPeriodOf,
  filerCategoryOf,
  partsOf,
  type FilerCategory,
  type Form8858Parts,
} from "./scope.js";
import { averageRate } from "./translation.js";

export type Form8858Event = "initial" | "final";

export interface Form8858Copy {
  key: string;
  slug: string;
  entity: ForeignDisregardedEntityFactValue;
  category: FilerCategory;
  parts: Form8858Parts;
  /* The Initial or Final box this copy checks. */
  event?: Form8858Event;
  period: AccountingPeriod;
  /* The answers the copy waits for (answers.ts); its key is then a pending input. */
  missing: string[];
  scheduleC?: ScheduleCFigures;
  scheduleF?: { beginning: BalanceSheetLines; end: BalanceSheetLines };
  scheduleH?: ScheduleHFigures;
  scheduleJ?: ScheduleJFigures;
}

const TAX_OWNER_KINDS = ["filer", "cfc", "cfp", "partnership"];
const UNIT_KINDS = ["disregarded_entity", "branch"];

/* A fact with the shape the copy reads: its strings, its kind of unit and of tax owner. */
export function isEntityValue(value: unknown): value is ForeignDisregardedEntityFactValue {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const taxOwner = record.taxOwner as Record<string, unknown> | undefined;
  return (
    typeof record.nameAndAddress === "string" &&
    typeof record.functionalCurrency === "string" &&
    UNIT_KINDS.includes(record.unit as string) &&
    typeof taxOwner === "object" &&
    taxOwner !== null &&
    TAX_OWNER_KINDS.includes(taxOwner.kind as string)
  );
}

/*
 * "Only one of these boxes can be checked on each Form 8858 filed ... if an
 * FDE is formed or aquired, and terminated or disposed of, within the same tax
 * year ... you are required to file a separate Form 8858 for each event"
 * (irs-8858-inst-2025::sec::initial-form-or-final-form-8858::b01).
 */
function eventsOf(entity: ForeignDisregardedEntityFactValue): Array<Form8858Event | undefined> {
  const events: Form8858Event[] = [];
  if (entity.formedOrAcquiredThisYear === true) events.push("initial");
  if (entity.terminatedOrDisposedThisYear === true) events.push("final");
  return events.length === 0 ? [undefined] : events;
}

function copyOf(
  fact: ForeignDisregardedEntityFact,
  event: Form8858Event | undefined,
): Form8858Copy {
  const entity = fact.value;
  const parts = partsOf(entity);
  const period = accountingPeriodOf(entity);
  const rate = averageRate(entity.functionalCurrency, period);
  return {
    key: fact.key,
    slug: fact.slug,
    entity,
    category: filerCategoryOf(entity),
    parts,
    event,
    period,
    missing: missingAnswers(entity, parts, period),
    scheduleC: parts.scheduleC ? scheduleCFigures(entity, rate) : undefined,
    scheduleF: parts.scheduleF ? scheduleFFigures(entity) : undefined,
    scheduleH: parts.scheduleH ? scheduleHFigures(entity, rate) : undefined,
    scheduleJ: parts.scheduleJ ? scheduleJFigures(entity.incomeTaxes ?? [], period) : undefined,
  };
}

/* The copies of every entity this filer files, in the order recorded. */
export function form8858Copies(facts: ReadonlyArray<ForeignDisregardedEntityFact>): Form8858Copy[] {
  return facts.flatMap((fact) => eventsOf(fact.value).map((event) => copyOf(fact, event)));
}
