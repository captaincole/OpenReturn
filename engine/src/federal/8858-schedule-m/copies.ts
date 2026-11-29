/*
 * The return's Schedules M (Form 8858): one for each entity whose Form 8858
 * files, whose filer category completes Schedule M (scope.ts), and that had a
 * transaction with the filer or a related entity in its year. Each copy
 * carries its entity (the header), its set of column headings, the rate and
 * its figured columns.
 */

import type {
  ForeignDisregardedEntityFactValue,
  ForeignDisregardedEntityScheduleMFact,
  ForeignDisregardedEntityScheduleMValue,
  ScheduleMColumn,
} from "../../facts/index.js";
import type { Form8858Copy } from "../8858/copies.js";
import { averageRate, type TranslationRate } from "../8858/translation.js";
import { isScheduleMAnswerComplete, statesNoTransactions } from "./answers.js";
import { columnLines, type ColumnLines } from "./lines.js";
import { COLUMNS_OF_SET, columnSetOf, completesScheduleM, type ColumnSet } from "./scope.js";

export interface ScheduleMCopy {
  /* The entity's own fact key (foreign_disregarded_entity.<slug>). */
  entityKey: string;
  /* The Schedule M answer's key (foreign_disregarded_entity.<slug>.schedule_m). */
  key: string;
  entity: ForeignDisregardedEntityFactValue;
  columnSet: ColumnSet;
  /* The average rate of the entity's tax year, or why the engine has none. */
  rate: TranslationRate;
  /* The figured columns of a complete answer; undefined while the answer waits. */
  columns?: Partial<Record<ScheduleMColumn, ColumnLines>>;
}

/* An entity that may need a Schedule M, with its answer if one is stated. */
interface Candidate {
  copy: Form8858Copy;
  key: string;
  answer?: ForeignDisregardedEntityScheduleMFact;
}

/*
 * DECISION (2026-11-29, by the author, 8858-schedule-m-1): one Schedule M for
 * each entity, even when Form 8858 prints two copies for the entity (formed
 * and disposed of in the same year). Texts: "A Schedule M (Form 8858) must be
 * filed with each Form 8858 if the FDE or FB entered into any transaction"
 * (irs-8858-inst-2025::sec::schedule-m-form::b01) and "you are required to
 * file a separate Form 8858 for each event"
 * (initial-form-or-final-form-8858::b01); against the face, "Complete a
 * separate Schedule M for each FDE or FB. Enter the totals for each type of
 * transaction that occurred during the annual accounting period"
 * (irs-8858-schm-face-2025::sec::face-page-1::b02). The engine follows the
 * face, because the totals of one year printed twice would report each
 * transaction twice.
 */
function entityCopies(copies: ReadonlyArray<Form8858Copy>): Form8858Copy[] {
  return copies.filter(
    (copy, index) => copies.findIndex((other) => other.key === copy.key) === index,
  );
}

/* The entities whose filer category completes Schedule M, each with its answer. */
export function candidatesOf(
  form8858Copies: ReadonlyArray<Form8858Copy>,
  answers: ReadonlyArray<ForeignDisregardedEntityScheduleMFact>,
  keyOf: (slug: string) => string,
): Candidate[] {
  return entityCopies(form8858Copies)
    .filter((copy) => completesScheduleM(copy.category, copy.entity.taxOwner))
    .map((copy) => ({
      copy,
      key: keyOf(copy.slug),
      answer: answers.find((answer) => answer.slug === copy.slug),
    }));
}

/* A complete "no transactions" answer: "must be filed ... if the FDE or FB entered into any transaction" (schedule-m-form::b01). */
export function hasNoTransactions(candidate: Candidate): boolean {
  const value = candidate.answer?.value;
  const set = columnSetOf(candidate.copy.entity.taxOwner);
  return statesNoTransactions(value) && isScheduleMAnswerComplete(value, set);
}

/* The answer waits: none is stated, or it is not complete (answers.ts). */
export function isWaiting(candidate: Candidate): boolean {
  const set = columnSetOf(candidate.copy.entity.taxOwner);
  return !isScheduleMAnswerComplete(candidate.answer?.value, set);
}

/* Each column of the set that the answer fills, figured at the rate (lines.ts). */
function figuredColumns(
  value: ForeignDisregardedEntityScheduleMValue,
  set: ColumnSet,
  rate: TranslationRate,
): Partial<Record<ScheduleMColumn, ColumnLines>> {
  const columns: Partial<Record<ScheduleMColumn, ColumnLines>> = {};
  if (!rate.ok) return columns;
  for (const column of COLUMNS_OF_SET[set]) {
    const amounts = value.columns?.[column];
    if (amounts !== undefined) columns[column] = columnLines(amounts, rate.rate);
  }
  return columns;
}

/*
 * One copy. "In translating the amounts from functional currency to U.S.
 * dollars, use the average exchange rate for the FDE's or FB's tax year"
 * (schedule-m-form::b01): Form 8858's own average rate of the entity's annual
 * accounting period (decision 8858-1).
 */
export function scheduleMCopyOf(candidate: Candidate): ScheduleMCopy {
  const { copy, key, answer } = candidate;
  const columnSet = columnSetOf(copy.entity.taxOwner);
  const rate = averageRate(copy.entity.functionalCurrency, copy.period);
  const complete = answer !== undefined && !isWaiting(candidate);
  return {
    entityKey: copy.key,
    key,
    entity: copy.entity,
    columnSet,
    rate,
    columns: complete ? figuredColumns(answer.value, columnSet, rate) : undefined,
  };
}
