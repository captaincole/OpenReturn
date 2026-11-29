/*
 * How a Form 8865 binding reaches its copy: the gaps that make a field
 * unsupported, the schedules that a category leaves blank, and the rows of a
 * table on the face. Each binding file (page1.ts, schedulesA.ts,
 * statementBindings.ts, booksBindings.ts, transactionBindings.ts) builds on these.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { SchedulesCompleted } from "./categories.js";
import type { Form8865Copy, Form8865GapCopy, Form8865Statements } from "./copy.js";
import type { Form8865FilingInfo } from "./filingInfo.js";

export type Value = string | number | boolean | Unsupported | undefined;
export type Binding = (form: unknown, info: Form8865FilingInfo) => Value;

const isGapCopy = (copy: Form8865Copy | Form8865GapCopy): copy is Form8865GapCopy => "gap" in copy;

/* This copy's partnership: the first copy is the first partnership's. */
function copyOf(info: Form8865FilingInfo): Form8865Copy | Form8865GapCopy | undefined {
  return info.form8865Copies?.[info.form8865CopyIndex ?? 0];
}

/* A field of this copy. The form's gap, or a partnership fact that lacks an answer, makes it unsupported. */
export function fromCopy(pick: (copy: Form8865Copy, info: Form8865FilingInfo) => Value): Binding {
  return (_, info) => {
    if (info.form8865Gap) return unsupported(info.form8865Gap);
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    return isGapCopy(copy) ? unsupported(copy.gap) : pick(copy, info);
  };
}

/* A field that an individual's form leaves blank; still a gap when the copy is. */
export const blankForAnIndividual: Binding = fromCopy(() => undefined);

/* An amount in dollars: with no rate for the functional currency it is unsupported. */
export function amountOf(pick: (copy: Form8865Copy) => number | undefined): Binding {
  return fromCopy((copy) => (copy.amountGap ? unsupported(copy.amountGap) : pick(copy)));
}

/* A checked box prints; an unchecked one is blank. */
export const checked = (answer: boolean | undefined): true | undefined =>
  answer === true ? true : undefined;

/* The "Yes" and "No" boxes of one answer. */
export function yesNoBoxes(
  prefix: string,
  answer: (copy: Form8865Copy) => boolean | undefined,
): Record<string, Binding> {
  return {
    [`${prefix}_yes`]: fromCopy((copy) => checked(answer(copy) === true)),
    [`${prefix}_no`]: fromCopy((copy) => checked(answer(copy) === false)),
  };
}

/*
 * A field of the partnership's statements, on a schedule the filer completes.
 * A schedule the category does not complete is blank; one that waits for the
 * statements fact is blank, and the resolver lists the fact as missing.
 */
export function fromStatements(
  completed: (completes: SchedulesCompleted, statements: Form8865Statements) => boolean,
  pick: (statements: Form8865Statements) => Value,
  isAmount: boolean,
): Binding {
  return fromCopy((copy) => {
    const statements = copy.statements;
    if (statements === undefined || !completed(copy.completes, statements)) return undefined;
    if (isAmount && copy.amountGap) return unsupported(copy.amountGap);
    return pick(statements);
  });
}

/* A table on the face with room for `capacity` rows; more rows need a statement the engine does not write. */
export function rowOf<Row>(
  rows: (copy: Form8865Copy) => Row[] | undefined,
  index: number,
  capacity: number,
  table: string,
  pick: (row: Row, copy: Form8865Copy) => Value,
): Binding {
  return fromCopy((copy) => {
    const list = rows(copy) ?? [];
    if (list.length > capacity) {
      return unsupported(
        `${table} lists ${list.length} rows; the form has room for ${capacity}, and the rest ` +
          "go on an attached statement, which the engine does not write.",
      );
    }
    const row = list[index];
    return row === undefined ? undefined : pick(row, copy);
  });
}
